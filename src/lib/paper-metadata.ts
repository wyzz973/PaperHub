import { extractFromPdf } from "@/lib/pdf-parse";
import {
  searchByTitle,
  searchByDoi,
  searchByArxivId,
  type FormattedS2Paper,
} from "@/lib/semantic-scholar";

export interface PaperMetadata {
  title: string | null;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  arxivId: string | null;
  abstract: string | null;
  source: "semantic-scholar" | "pdf-extract" | "manual";
}

// Matches plain DOIs like "10.1234/something"
const DOI_PLAIN_REGEX = /^10\.\d{4,9}\/[-._;()/:A-Z0-9]+$/i;
// Matches DOI URLs like "https://doi.org/10.1234/something"
const DOI_URL_REGEX =
  /^https?:\/\/(?:dx\.)?doi\.org\/(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)$/i;

// arXiv ID patterns
// New format: 2301.12345, 2301.12345v2
const ARXIV_NEW_REGEX = /^(\d{4}\.\d{4,5})(v\d+)?$/;
// arXiv URL: https://arxiv.org/abs/2301.12345v2
const ARXIV_URL_REGEX =
  /^https?:\/\/arxiv\.org\/(?:abs|pdf)\/([\w.-]+?)(?:\.pdf)?$/i;
// Prefixed: arXiv:2301.12345v2
const ARXIV_PREFIX_REGEX = /^arxiv:([\w.-]+)$/i;

function s2PaperToMetadata(paper: FormattedS2Paper): PaperMetadata {
  return {
    title: paper.title || null,
    authors: paper.authors,
    year: paper.year,
    venue: paper.venue,
    doi: paper.doi,
    arxivId: paper.arxivId,
    abstract: paper.abstract,
    source: "semantic-scholar",
  };
}

/**
 * Extract a clean DOI string from various input formats.
 * Returns null if not a DOI.
 */
function extractDoi(input: string): string | null {
  const urlMatch = input.match(DOI_URL_REGEX);
  if (urlMatch) return urlMatch[1];

  if (DOI_PLAIN_REGEX.test(input)) return input;

  return null;
}

/**
 * Extract a clean arXiv ID from various input formats.
 * Returns null if not an arXiv ID.
 */
function extractArxivId(input: string): string | null {
  const urlMatch = input.match(ARXIV_URL_REGEX);
  if (urlMatch) return urlMatch[1];

  const prefixMatch = input.match(ARXIV_PREFIX_REGEX);
  if (prefixMatch) return prefixMatch[1];

  const newMatch = input.match(ARXIV_NEW_REGEX);
  if (newMatch) return input;

  return null;
}

/**
 * Parse a DOI or arXiv identifier (in many formats) and look up metadata via Semantic Scholar.
 */
export async function parseDoiOrArxiv(
  input: string
): Promise<PaperMetadata | null> {
  if (!input || !input.trim()) return null;

  const trimmed = input.trim();

  try {
    // Try DOI first
    const doi = extractDoi(trimmed);
    if (doi) {
      const paper = await searchByDoi(doi);
      if (paper) return s2PaperToMetadata(paper);
      // API failed but we know it's a DOI - return minimal info
      return {
        title: null,
        authors: [],
        year: null,
        venue: null,
        doi,
        arxivId: null,
        abstract: null,
        source: "manual",
      };
    }

    // Try arXiv ID
    const arxivId = extractArxivId(trimmed);
    if (arxivId) {
      const paper = await searchByArxivId(arxivId);
      if (paper) return s2PaperToMetadata(paper);
      // API failed but we know it's an arXiv ID
      return {
        title: null,
        authors: [],
        year: null,
        venue: null,
        doi: null,
        arxivId,
        abstract: null,
        source: "manual",
      };
    }

    return null;
  } catch (error) {
    console.error("[paper-metadata] parseDoiOrArxiv failed:", error);
    return null;
  }
}

/**
 * Full PDF metadata extraction pipeline:
 *   1. Parse PDF buffer to extract text, candidate title, candidate DOI
 *   2. If DOI found, look up via Semantic Scholar
 *   3. If no DOI result, try title search on Semantic Scholar
 *   4. Fallback to raw PDF-extracted data
 */
export async function parsePdfMetadata(
  buffer: Buffer
): Promise<PaperMetadata> {
  const fallback: PaperMetadata = {
    title: null,
    authors: [],
    year: null,
    venue: null,
    doi: null,
    arxivId: null,
    abstract: null,
    source: "manual",
  };

  if (!buffer || buffer.length === 0) {
    return fallback;
  }

  try {
    const extracted = await extractFromPdf(buffer);

    // Try DOI lookup first (most reliable)
    if (extracted.candidateDoi) {
      const paper = await searchByDoi(extracted.candidateDoi);
      if (paper) return s2PaperToMetadata(paper);
    }

    // Try title search
    if (extracted.candidateTitle) {
      const paper = await searchByTitle(extracted.candidateTitle);
      if (paper) return s2PaperToMetadata(paper);
    }

    // Fallback: return whatever we could extract from PDF
    if (extracted.candidateTitle || extracted.candidateDoi) {
      return {
        title: extracted.candidateTitle,
        authors: [],
        year: null,
        venue: null,
        doi: extracted.candidateDoi,
        arxivId: null,
        abstract: null,
        source: "pdf-extract",
      };
    }

    return fallback;
  } catch (error) {
    console.error("[paper-metadata] parsePdfMetadata failed:", error);
    return fallback;
  }
}
