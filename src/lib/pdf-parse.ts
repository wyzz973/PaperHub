const DOI_REGEX = /10\.\d{4,9}\/[-._;()/:A-Z0-9]+/i;

export interface PdfExtractResult {
  text: string;
  candidateTitle: string | null;
  candidateDoi: string | null;
}

/**
 * Extract text, candidate title, and candidate DOI from the first page of a PDF buffer.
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
    // pdf-parse v2 API: new PDFParse(Uint8Array) → load() → getText()/getInfo()
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { PDFParse } = require("pdf-parse");
    const uint8 = new Uint8Array(buffer);
    const parser = new PDFParse(uint8);
    await parser.load();

    // Get info (title, author from PDF metadata)
    let metaTitle = "";
    try {
      const info = await parser.getInfo();
      if (info && typeof info.Title === "string" && info.Title.trim().length > 5) {
        metaTitle = info.Title.trim();
      }
    } catch {
      // info extraction can fail, not critical
    }

    // Get text from first page
    let pageText = "";
    try {
      const textResult = await parser.getText();
      if (textResult?.pages?.length > 0) {
        pageText = String(textResult.pages[0].text || "").trim();
      }
    } catch {
      // text extraction can fail for scanned PDFs
    }

    parser.destroy();

    // --- Candidate DOI ---
    const doiMatch = pageText.match(DOI_REGEX);
    const candidateDoi = doiMatch ? doiMatch[0] : null;

    // --- Candidate Title ---
    let candidateTitle: string | null = null;

    // 1. Use PDF metadata title if available
    if (metaTitle) {
      candidateTitle = metaTitle;
    }

    // 2. Fallback: first substantial line that looks like a paper title
    //    Skip common journal/conference headers (e.g. "IEEE TRANSACTIONS ON...")
    if (!candidateTitle && pageText) {
      const skipPatterns = /^(IEEE|ACM|Springer|Elsevier|AAAI|proceedings|vol\.|volume|journal|transactions)/i;
      const lines = pageText.split(/\r?\n/);
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed.length > 10 && !skipPatterns.test(trimmed)) {
          candidateTitle = trimmed;
          break;
        }
      }
    }

    return { text: pageText, candidateTitle, candidateDoi };
  } catch (error) {
    console.error("[pdf-parse] Failed to parse PDF:", error);
    return empty;
  }
}
