import { NextRequest, NextResponse } from "next/server";
import { assertAuthenticated } from "@/lib/session";
import { parsePdfMetadata } from "@/lib/paper-metadata";

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50 MB

export async function POST(request: NextRequest) {
  // 1. Authentication
  try {
    await assertAuthenticated();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2. Parse FormData
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid form data" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  // 3. Validate it's a PDF
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File exceeds 50MB limit" },
      { status: 400 },
    );
  }
  const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
  if (ext !== ".pdf") {
    return NextResponse.json(
      { error: "Only PDF files are supported for metadata parsing" },
      { status: 400 },
    );
  }

  // 4. Parse metadata
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const metadata = await parsePdfMetadata(buffer);
    return NextResponse.json(metadata);
  } catch (err) {
    console.error("PDF metadata parsing failed:", err);
    return NextResponse.json(
      { error: "Failed to parse PDF metadata" },
      { status: 500 },
    );
  }
}
