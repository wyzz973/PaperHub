const S2_API_BASE = "https://api.semanticscholar.org/graph/v1";
const S2_FIELDS = "title,authors,year,venue,externalIds,abstract";
const REQUEST_TIMEOUT_MS = 10_000;

export interface S2Author {
  authorId: string | null;
  name: string;
}

export interface S2ExternalIds {
  DOI?: string;
  ArXiv?: string;
  [key: string]: string | undefined;
}

export interface S2Paper {
  paperId: string;
  title: string;
  authors: S2Author[];
  year: number | null;
  venue: string | null;
  externalIds: S2ExternalIds | null;
  abstract: string | null;
}

export interface FormattedS2Paper {
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  arxivId: string | null;
  abstract: string | null;
}

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Accept": "application/json",
  };
  const apiKey = process.env.SEMANTIC_SCHOLAR_API_KEY;
  if (apiKey) {
    headers["x-api-key"] = apiKey;
  }
  return headers;
}

async function fetchJson<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, {
      headers: getHeaders(),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(
        `[semantic-scholar] HTTP ${response.status} for ${url}`
      );
      return null;
    }

    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      console.error("[semantic-scholar] Request timed out:", url);
    } else {
      console.error("[semantic-scholar] Fetch failed:", error);
    }
    return null;
  }
}

/**
 * Format raw S2 paper data into our normalized structure.
 */
export function formatS2Paper(paper: S2Paper): FormattedS2Paper {
  return {
    title: paper.title ?? "",
    authors: (paper.authors ?? []).map((a) => a.name),
    year: paper.year ?? null,
    venue: paper.venue || null,
    doi: paper.externalIds?.DOI ?? null,
    arxivId: paper.externalIds?.ArXiv ?? null,
    abstract: paper.abstract ?? null,
  };
}

/**
 * Search for a paper by title. Returns the first matching result, or null.
 */
export async function searchByTitle(
  title: string
): Promise<FormattedS2Paper | null> {
  if (!title.trim()) return null;

  const query = encodeURIComponent(title.trim());
  const url = `${S2_API_BASE}/paper/search?query=${query}&limit=1&fields=${S2_FIELDS}`;

  interface SearchResponse {
    data?: S2Paper[];
  }

  const result = await fetchJson<SearchResponse>(url);
  if (!result?.data?.length) return null;

  return formatS2Paper(result.data[0]);
}

/**
 * Look up a paper by DOI.
 */
export async function searchByDoi(
  doi: string
): Promise<FormattedS2Paper | null> {
  if (!doi.trim()) return null;

  const cleanDoi = doi
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  const url = `${S2_API_BASE}/paper/DOI:${encodeURIComponent(cleanDoi)}?fields=${S2_FIELDS}`;

  const paper = await fetchJson<S2Paper>(url);
  if (!paper) return null;

  return formatS2Paper(paper);
}

/**
 * Look up a paper by arXiv ID.
 */
export async function searchByArxivId(
  arxivId: string
): Promise<FormattedS2Paper | null> {
  if (!arxivId.trim()) return null;

  // Strip "arXiv:" prefix and version suffix for the lookup
  const cleanId = arxivId
    .trim()
    .replace(/^arxiv:/i, "")
    .replace(/v\d+$/i, "");
  const url = `${S2_API_BASE}/paper/ARXIV:${encodeURIComponent(cleanId)}?fields=${S2_FIELDS}`;

  const paper = await fetchJson<S2Paper>(url);
  if (!paper) return null;

  return formatS2Paper(paper);
}
