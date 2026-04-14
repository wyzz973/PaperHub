/**
 * 根据论文标题搜索元数据
 * 优先 OpenAlex (100k/天)，备选 Semantic Scholar
 */

const TIMEOUT_MS = 8_000;

export interface PaperSearchResult {
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  arxivId: string | null;
}

/** OpenAlex API — 免费无需注册，100k 请求/天 */
async function searchOpenAlex(title: string): Promise<PaperSearchResult | null> {
  try {
    const url = `https://api.openalex.org/works?search=${encodeURIComponent(title)}&per_page=1&mailto=paper-system@example.com`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;

    const json = await res.json();
    const work = json.results?.[0];
    if (!work) return null;

    // 检查相关度 — 标题至少部分匹配
    const resultTitle = (work.title || "").toLowerCase();
    const queryTitle = title.toLowerCase();
    const queryWords = queryTitle.split(/\s+/).filter((w: string) => w.length > 3);
    const matchCount = queryWords.filter((w: string) => resultTitle.includes(w)).length;
    if (queryWords.length > 0 && matchCount / queryWords.length < 0.5) return null;

    // 提取 arXiv ID (OpenAlex ids 格式: {openalex_id, doi, ...})
    let arxivId: string | null = null;
    const ids = work.ids || {};
    if (ids.openalex) {
      // OpenAlex 的 biblio 字段里可能有 arXiv
    }
    // 从 alternate host locations 提取 arXiv
    for (const loc of work.locations || []) {
      const landingUrl = loc.landing_page_url || "";
      const match = landingUrl.match(/arxiv\.org\/abs\/([0-9.]+)/);
      if (match) { arxivId = match[1]; break; }
    }

    return {
      title: work.title || "",
      authors: (work.authorships || []).map((a: { author?: { display_name?: string } }) => a.author?.display_name || "").filter(Boolean),
      year: work.publication_year || null,
      venue: work.primary_location?.source?.display_name || null,
      doi: work.doi ? work.doi.replace("https://doi.org/", "") : null,
      arxivId,
    };
  } catch {
    return null;
  }
}

/** CrossRef API — 免费备选 */
async function searchCrossRef(title: string): Promise<PaperSearchResult | null> {
  try {
    const url = `https://api.crossref.org/works?query.title=${encodeURIComponent(title)}&rows=1&mailto=paper-system@example.com`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) return null;

    const json = await res.json();
    const item = json.message?.items?.[0];
    if (!item) return null;

    return {
      title: Array.isArray(item.title) ? item.title[0] : item.title || "",
      authors: (item.author || []).map((a: { given?: string; family?: string }) =>
        [a.given, a.family].filter(Boolean).join(" ")
      ),
      year: item.published?.["date-parts"]?.[0]?.[0] || null,
      venue: Array.isArray(item["container-title"]) ? item["container-title"][0] : null,
      doi: item.DOI || null,
      arxivId: null,
    };
  } catch {
    return null;
  }
}

/** 综合搜索：OpenAlex 优先，CrossRef 备选 */
export async function searchPaperByTitle(title: string): Promise<PaperSearchResult | null> {
  if (!title.trim() || title.trim().length < 10) return null;

  // 先试 OpenAlex
  const result = await searchOpenAlex(title);
  if (result) return result;

  // 备选 CrossRef
  return searchCrossRef(title);
}
