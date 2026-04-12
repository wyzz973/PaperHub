import { NextRequest, NextResponse } from "next/server";
import { assertAuthenticated } from "@/lib/session";
import { saveFile } from "@/lib/upload";

const ALLOWED_EXTENSIONS = new Set([".pdf", ".ppt", ".pptx"]);
const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);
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

  // 3. Empty file check
  if (file.size === 0) {
    return NextResponse.json(
      { error: "File is empty" },
      { status: 400 },
    );
  }

  // 4. File size check
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: "File exceeds 50MB limit" },
      { status: 400 },
    );
  }

  // 5. File type check (extension + MIME)
  const ext = file.name
    .slice(file.name.lastIndexOf("."))
    .toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${ext}. Allowed: PDF, PPT, PPTX` },
      { status: 400 },
    );
  }
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: `Unsupported MIME type: ${file.type}` },
      { status: 400 },
    );
  }

  // 6. Save file
  try {
    const relativePath = await saveFile(file);
    return NextResponse.json({
      path: relativePath,
      filename: file.name,
    });
  } catch (err) {
    console.error("File upload failed:", err);
    return NextResponse.json(
      { error: "Failed to save file" },
      { status: 500 },
    );
  }
}
