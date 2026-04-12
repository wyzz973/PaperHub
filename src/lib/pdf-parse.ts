const DOI_REGEX = /10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i;

export interface PdfExtractResult {
  text: string;
  candidateTitle: string | null;
  candidateDoi: string | null;
}

/**
 * Extract text, candidate title, and candidate DOI from the first page of a PDF buffer.
 *
 * Handles edge cases:
 * - Empty / corrupted PDFs
 * - Scanned (image-only) PDFs that produce no text
 * - PDF metadata Title field
 */
export async function extractFromPdf(
  buffer: Buffer
): Promise<PdfExtractResult> {
  const empty: PdfExtractResult = {
    text: "",
    candidateTitle: null,
    candidateDoi: null,
  };

  if (!buffer || buffer.length === 0) {
    return empty;
  }

  try {
    // Dynamic import to avoid canvas polyfill issues at build time
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse");
    const data = await pdfParse(buffer, { max: 1 });
    const text = (data.text ?? "").trim();

    // --- Candidate DOI ---
    const doiMatch = text.match(DOI_REGEX);
    const candidateDoi = doiMatch ? doiMatch[0] : null;

    // --- Candidate Title ---
    let candidateTitle: string | null = null;

    // 1. Try PDF metadata Title
    const metaTitle =
      typeof data.info?.Title === "string" ? data.info.Title.trim() : "";
    if (metaTitle.length > 10) {
      candidateTitle = metaTitle;
    }

    // 2. Fallback: first substantial non-empty line from the first page
    if (!candidateTitle && text) {
      const lines = text.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length > 10) {
          candidateTitle = trimmed;
          break;
        }
      }
    }

    return { text, candidateTitle, candidateDoi };
  } catch (error) {
    console.error("[pdf-parse] Failed to parse PDF:", error);
    return empty;
  }
}
