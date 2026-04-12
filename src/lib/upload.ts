import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export const UPLOAD_DIR =
  process.env.UPLOAD_DIR || path.join(process.cwd(), "data", "uploads");

/**
 * Save an uploaded file to disk under /data/uploads/{year}/{month}/{uuid}{ext}.
 * Creates intermediate directories automatically.
 *
 * @returns The relative path from UPLOAD_DIR (e.g. "2026/04/abc123.pdf")
 */
export async function saveFile(file: File): Promise<string> {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, "0");

  const ext = path.extname(file.name) || "";
  const filename = `${uuidv4()}${ext}`;
  const relativePath = path.join(year, month, filename);

  const dirPath = path.join(UPLOAD_DIR, year, month);
  await mkdir(dirPath, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, relativePath), buffer);

  return relativePath;
}

/**
 * Convert a relative upload path to an absolute filesystem path.
 */
export function getAbsolutePath(relativePath: string): string {
  return path.join(UPLOAD_DIR, relativePath);
}
