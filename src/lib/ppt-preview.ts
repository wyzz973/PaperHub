import { execFile } from "child_process";
import { stat, mkdir, rename } from "fs/promises";
import path from "path";
import { promisify } from "util";
import { UPLOAD_DIR } from "@/lib/upload";

const execFileAsync = promisify(execFile);

const CACHE_DIR = path.join(UPLOAD_DIR, "cache");

function getSofficePath(): string {
  // Check common locations
  const candidates = [
    "/opt/homebrew/bin/soffice",
    "/usr/local/bin/soffice",
    "/usr/bin/soffice",
    "/usr/bin/libreoffice",
    "soffice",
  ];
  return process.env.SOFFICE_PATH || candidates[0];
}

/**
 * Convert a PPT/PPTX file to PDF using LibreOffice.
 * Returns the absolute path to the cached PDF.
 * Caches the result — re-converts only if source is newer than cache.
 */
export async function convertPptToPdf(
  relativePath: string,
): Promise<string | null> {
  const ext = path.extname(relativePath).toLowerCase();
  if (ext !== ".ppt" && ext !== ".pptx") {
    return null;
  }

  const sourcePath = path.join(UPLOAD_DIR, relativePath);

  // Cache path: data/uploads/cache/<same-relative-path>.pdf
  const pdfRelative = relativePath.replace(/\.(pptx?)$/i, ".pdf");
  const cachePath = path.join(CACHE_DIR, pdfRelative);
  const cacheDir = path.dirname(cachePath);

  // Check if cached PDF exists and is newer than source
  try {
    const [srcStat, cacheStat] = await Promise.all([
      stat(sourcePath),
      stat(cachePath),
    ]);
    if (cacheStat.mtimeMs >= srcStat.mtimeMs) {
      return cachePath;
    }
  } catch {
    // Cache doesn't exist yet, proceed with conversion
  }

  // Ensure cache directory exists
  await mkdir(cacheDir, { recursive: true });

  // Convert using LibreOffice
  const soffice = getSofficePath();
  try {
    await execFileAsync(soffice, [
      "--headless",
      "--convert-to",
      "pdf",
      "--outdir",
      cacheDir,
      sourcePath,
    ], { timeout: 30000 });

    // LibreOffice outputs the PDF with the same basename in outdir
    const baseName = path.basename(sourcePath).replace(/\.(pptx?)$/i, ".pdf");
    const outputPath = path.join(cacheDir, baseName);

    // If the output file name doesn't match our expected cache path, rename it
    if (outputPath !== cachePath) {
      try {
        await rename(outputPath, cachePath);
      } catch {
        // outputPath might already be the right name
        return outputPath;
      }
    }

    return cachePath;
  } catch (err) {
    console.error("PPT to PDF conversion failed:", err);
    return null;
  }
}
