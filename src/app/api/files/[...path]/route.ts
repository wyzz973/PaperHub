import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
import { assertAuthenticated } from "@/lib/session";
import { UPLOAD_DIR } from "@/lib/upload";
import { convertPptToPdf } from "@/lib/ppt-preview";

const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

const PPT_EXTENSIONS = new Set([".ppt", ".pptx"]);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    await assertAuthenticated();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { path: segments } = await params;
  const relativePath = segments.join("/");

  // Prevent path traversal
  const absolutePath = path.resolve(UPLOAD_DIR, relativePath);
  if (!absolutePath.startsWith(path.resolve(UPLOAD_DIR))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const fileStat = await stat(absolutePath);
    if (!fileStat.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = path.extname(absolutePath).toLowerCase();
    const action = request.nextUrl.searchParams.get("action") || "view";
    const filename = path.basename(absolutePath);

    // PPT preview: convert to PDF and serve that instead
    if (action === "view" && PPT_EXTENSIONS.has(ext)) {
      const pdfPath = await convertPptToPdf(relativePath);
      if (pdfPath) {
        const pdfBuffer = await readFile(pdfPath);
        const pdfStat = await stat(pdfPath);
        return new NextResponse(pdfBuffer, {
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": "inline",
            "Content-Length": String(pdfStat.size),
          },
        });
      }
      // Conversion failed — fall through to download the original
    }

    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const disposition =
      action === "download"
        ? `attachment; filename="${encodeURIComponent(filename)}"`
        : "inline";

    const fileBuffer = await readFile(absolutePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(fileStat.size),
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
