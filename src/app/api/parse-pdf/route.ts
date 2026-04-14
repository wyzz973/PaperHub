export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { parsePdfMetadata, parseDoiOrArxiv } from "@/lib/paper-metadata";
import { searchPaperByTitle } from "@/lib/paper-search";
import { getAbsolutePath } from "@/lib/upload";
import { readFile } from "fs/promises";

async function checkAuth() {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

// GET: DOI / arXiv ID lookup
export async function GET(request: NextRequest) {
  const authError = await checkAuth();
  if (authError) return authError;

  const lookup = request.nextUrl.searchParams.get("lookup");
  const titleQuery = request.nextUrl.searchParams.get("title");

  // Title-based search via OpenAlex + CrossRef
  if (titleQuery?.trim()) {
    try {
      const result = await searchPaperByTitle(titleQuery.trim());
      if (!result) {
        return NextResponse.json(
          { error: "未找到匹配的论文", metadata: null },
          { status: 404 }
        );
      }
      return NextResponse.json({
        metadata: {
          title: result.title,
          authors: result.authors,
          year: result.year,
          venue: result.venue,
          doi: result.doi,
          arxivId: result.arxivId,
        },
      });
    } catch (err) {
      console.error("Title search failed:", err);
      return NextResponse.json(
        { error: "查询失败，请稍后重试", metadata: null },
        { status: 500 }
      );
    }
  }

  // DOI / arXiv ID lookup
  if (!lookup?.trim()) {
    return NextResponse.json(
      { error: "Missing lookup or title parameter" },
      { status: 400 }
    );
  }

  try {
    const metadata = await parseDoiOrArxiv(lookup.trim());
    if (!metadata) {
      return NextResponse.json(
        { error: "未找到匹配的论文，请检查 DOI 或 arXiv ID", metadata: null },
        { status: 404 }
      );
    }
    return NextResponse.json({ metadata });
  } catch (err) {
    console.error("DOI/arXiv lookup failed:", err);
    return NextResponse.json(
      { error: "查询失败，请稍后重试", metadata: null },
      { status: 500 }
    );
  }
}

// POST: PDF file upload parse OR path-based parse
export async function POST(request: NextRequest) {
  const authError = await checkAuth();
  if (authError) return authError;

  const contentType = request.headers.get("content-type") || "";

  // Mode 1: JSON body with { path } — parse already-uploaded PDF
  if (contentType.includes("application/json")) {
    try {
      const body = await request.json();
      const path = body.path as string;
      if (!path) {
        return NextResponse.json({ error: "Missing path" }, { status: 400 });
      }

      const absPath = getAbsolutePath(path);
      const buffer = await readFile(absPath);
      const metadata = await parsePdfMetadata(buffer);
      return NextResponse.json({ metadata });
    } catch (err) {
      console.error("PDF path parse failed:", err);
      return NextResponse.json(
        { error: "Failed to parse PDF", metadata: null },
        { status: 500 }
      );
    }
  }

  // Mode 2: FormData with file — parse inline PDF
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (file.size === 0) {
      return NextResponse.json({ error: "File is empty" }, { status: 400 });
    }

    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    if (ext !== ".pdf") {
      return NextResponse.json(
        { error: "Only PDF files are supported" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const metadata = await parsePdfMetadata(buffer);
    return NextResponse.json({ metadata });
  } catch (err) {
    console.error("PDF parse failed:", err);
    return NextResponse.json(
      { error: "Failed to parse PDF", metadata: null },
      { status: 500 }
    );
  }
}
