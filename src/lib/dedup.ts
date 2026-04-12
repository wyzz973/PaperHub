import { prisma } from "@/lib/prisma";
import { compareTwoStrings } from "string-similarity";

const FUZZY_THRESHOLD = 0.85;

export interface MatchedPaper {
  id: string;
  title: string;
  doi: string | null;
}

export interface DedupResult {
  isDuplicate: boolean;
  confidence: "exact" | "high" | "none";
  matchedPaper?: MatchedPaper;
}

/**
 * Normalize a title for comparison:
 * - lowercase
 * - strip punctuation (keep CJK and alphanumeric)
 * - collapse whitespace
 */
export function normalizeTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Normalize a DOI for comparison:
 * - strip common URL prefixes
 * - lowercase
 * - trim
 */
function normalizeDoi(doi: string): string {
  return doi
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
}

/**
 * Check if a paper is a duplicate in the database.
 *
 * Three-tier strategy:
 *   1. DOI exact match (highest priority)
 *   2. Normalized title exact match
 *   3. Fuzzy title match (string-similarity >= 0.85 -> "high" confidence suspect)
 */
export async function checkDuplicate(
  title: string,
  doi?: string | null
): Promise<DedupResult> {
  try {
    // Guard: empty title and no DOI means nothing to compare
    if (!title.trim() && !doi?.trim()) {
      return { isDuplicate: false, confidence: "none" };
    }

    // --- Stage 1: DOI exact match ---
    if (doi && doi.trim()) {
      const normalizedInput = normalizeDoi(doi);
      // Fetch all papers that have a DOI set
      const papersWithDoi = await prisma.paper.findMany({
        where: { doi: { not: null } },
        select: { id: true, title: true, doi: true },
      });

      for (const paper of papersWithDoi) {
        if (paper.doi && normalizeDoi(paper.doi) === normalizedInput) {
          return {
            isDuplicate: true,
            confidence: "exact",
            matchedPaper: { id: paper.id, title: paper.title, doi: paper.doi },
          };
        }
      }
    }

    // --- Stage 2 & 3: title-based matching ---
    if (!title.trim()) {
      return { isDuplicate: false, confidence: "none" };
    }

    const normalizedInput = normalizeTitle(title);
    if (!normalizedInput) {
      return { isDuplicate: false, confidence: "none" };
    }

    const allPapers = await prisma.paper.findMany({
      select: { id: true, title: true, doi: true },
    });

    // Stage 2: exact normalized title match
    for (const paper of allPapers) {
      if (normalizeTitle(paper.title) === normalizedInput) {
        return {
          isDuplicate: true,
          confidence: "exact",
          matchedPaper: { id: paper.id, title: paper.title, doi: paper.doi },
        };
      }
    }

    // Stage 3: fuzzy title match
    let bestScore = 0;
    let bestMatch: MatchedPaper | undefined;

    for (const paper of allPapers) {
      const score = compareTwoStrings(
        normalizedInput,
        normalizeTitle(paper.title)
      );
      if (score >= FUZZY_THRESHOLD && score > bestScore) {
        bestScore = score;
        bestMatch = { id: paper.id, title: paper.title, doi: paper.doi };
      }
    }

    if (bestMatch) {
      return {
        isDuplicate: true,
        confidence: "high",
        matchedPaper: bestMatch,
      };
    }

    return { isDuplicate: false, confidence: "none" };
  } catch (error) {
    console.error("[dedup] checkDuplicate failed:", error);
    // On error, assume no duplicate so as not to block the user
    return { isDuplicate: false, confidence: "none" };
  }
}
