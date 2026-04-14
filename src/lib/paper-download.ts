/**
 * 论文 PDF 自动下载
 * 瀑布式：arXiv → Unpaywall → Semantic Scholar
 */

const TIMEOUT_MS = 15_000;
const CONTACT_EMAIL = "paper-system@example.com";

export interface PdfDownloadResult {
  buffer: Buffer;
  source: "arxiv" | "unpaywall" | "semantic-scholar";
  url: string;
}

/** 1. arXiv — 直接下载 PDF (100% 成功率) */
async function downloadFromArxiv(arxivId: string): Promise<PdfDownloadResult | null> {
  if (!arxivId) return null;
  const cleanId = arxivId.replace(/^arxiv:/i, "").replace(/v\d+$/i, "");
  const url = `https://arxiv.org/pdf/${cleanId}`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "follow",
    });
    if (!res.ok) return null;

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("pdf")) return null;

    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.length < 1000) return null; // too small, probably error page

    return { buffer, source: "arxiv", url };
  } catch {
    return null;
  }
}

/** 2. Unpaywall — 通过 DOI 查找开放获取 PDF (~30-40%) */
async function downloadFromUnpaywall(doi: string): Promise<PdfDownloadResult | null> {
  if (!doi) return null;
  const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");

  try {
    // 先查 OA 链接
    const apiUrl = `https://api.unpaywall.org/v2/${encodeURIComponent(cleanDoi)}?email=${CONTACT_EMAIL}`;
    const res = await fetch(apiUrl, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = await res.json();
    const pdfUrl =
      data.best_oa_location?.url_for_pdf ||
      data.best_oa_location?.url;

    if (!pdfUrl) return null;

    // 下载 PDF
    const pdfRes = await fetch(pdfUrl, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "follow",
    });
    if (!pdfRes.ok) return null;

    const contentType = pdfRes.headers.get("content-type") || "";
    // 有些链接返回的是 HTML 页面而不是 PDF
    if (contentType.includes("html")) return null;

    const buffer = Buffer.from(await pdfRes.arrayBuffer());
    if (buffer.length < 1000) return null;

    return { buffer, source: "unpaywall", url: pdfUrl };
  } catch {
    return null;
  }
}

/** 3. Semantic Scholar — openAccessPdf (~20-30%) */
async function downloadFromSemanticScholar(doi: string): Promise<PdfDownloadResult | null> {
  if (!doi) return null;
  const cleanDoi = doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");

  try {
    const apiUrl = `https://api.semanticscholar.org/graph/v1/paper/DOI:${encodeURIComponent(cleanDoi)}?fields=openAccessPdf`;
    const res = await fetch(apiUrl, {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = await res.json();
    const pdfUrl = data.openAccessPdf?.url;
    if (!pdfUrl) return null;

    const pdfRes = await fetch(pdfUrl, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      redirect: "follow",
    });
    if (!pdfRes.ok) return null;

    const contentType = pdfRes.headers.get("content-type") || "";
    if (contentType.includes("html")) return null;

    const buffer = Buffer.from(await pdfRes.arrayBuffer());
    if (buffer.length < 1000) return null;

    return { buffer, source: "semantic-scholar", url: pdfUrl };
  } catch {
    return null;
  }
}

/** 瀑布式下载：arXiv → Unpaywall → Semantic Scholar */
export async function downloadPaperPdf(opts: {
  arxivId?: string | null;
  doi?: string | null;
}): Promise<PdfDownloadResult | null> {
  // 1. arXiv (最高优先级，100% 成功率)
  if (opts.arxivId) {
    const result = await downloadFromArxiv(opts.arxivId);
    if (result) return result;
  }

  // 2. Unpaywall (DOI → OA PDF)
  if (opts.doi) {
    const result = await downloadFromUnpaywall(opts.doi);
    if (result) return result;
  }

  // 3. Semantic Scholar (DOI → openAccessPdf)
  if (opts.doi) {
    const result = await downloadFromSemanticScholar(opts.doi);
    if (result) return result;
  }

  return null;
}
