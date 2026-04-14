"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FileUpload } from "@/components/file-upload";
import { TagSelect } from "@/components/tag-select";
import { PaperDedupAlert } from "@/components/paper-dedup-alert";
import { addPaper } from "@/actions/papers";
import type { DedupResult } from "@/lib/dedup";
import { Loader2, Search } from "lucide-react";

export default function NewPaperPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("pdf");

  // Form state
  const [title, setTitle] = useState("");
  const [authors, setAuthors] = useState("");
  const [year, setYear] = useState("");
  const [venue, setVenue] = useState("");
  const [doi, setDoi] = useState("");
  const [arxivId, setArxivId] = useState("");
  const [note, setNote] = useState("");
  const [tags, setTags] = useState<string[]>([]);

  // PDF upload state
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pdfPath, setPdfPath] = useState("");

  // DOI/arXiv lookup
  const [lookupId, setLookupId] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  // Title search + PDF download state
  const [searching, setSearching] = useState(false);
  const [searchMsg, setSearchMsg] = useState("");
  const [downloading, setDownloading] = useState(false);

  // Dedup state
  const [dedup, setDedup] = useState<DedupResult | null>(null);
  const [dedupOpen, setDedupOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forceAdd, setForceAdd] = useState(false);

  async function handlePdfUpload(file: File) {
    setPdfFile(file);
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) throw new Error(uploadData.error);
      setPdfPath(uploadData.path);

      const parseRes = await fetch("/api/parse-pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ path: uploadData.path }),
      });
      const parseData = await parseRes.json();
      if (parseRes.ok && parseData.metadata) {
        const m = parseData.metadata;
        if (m.title) setTitle(m.title);
        if (m.authors) {
          setAuthors(Array.isArray(m.authors) ? m.authors.filter(Boolean).join(", ") : m.authors);
        }
        if (m.year) setYear(String(m.year));
        if (m.venue) setVenue(m.venue);
        if (m.doi) setDoi(m.doi);
      }
    } catch (err) {
      console.error("PDF upload/parse failed:", err);
    } finally {
      setUploading(false);
    }
  }

  async function handleLookup() {
    if (!lookupId.trim()) return;
    setLookingUp(true);
    try {
      const res = await fetch(
        `/api/parse-pdf?lookup=${encodeURIComponent(lookupId.trim())}`
      );
      const data = await res.json();
      if (res.ok && data.metadata) {
        const m = data.metadata;
        if (m.title) setTitle(m.title);
        if (m.authors) {
          setAuthors(Array.isArray(m.authors) ? m.authors.filter(Boolean).join(", ") : m.authors);
        }
        if (m.year) setYear(String(m.year));
        if (m.venue) setVenue(m.venue);
        if (m.doi) setDoi(m.doi);
      } else if (data.error) {
        console.warn("Lookup returned error:", data.error);
      }
    } catch (err) {
      console.error("Lookup failed:", err);
    } finally {
      setLookingUp(false);
    }
  }

  async function handleTitleSearch() {
    if (!title.trim() || title.trim().length < 10) return;
    setSearching(true);
    setSearchMsg("");
    try {
      const res = await fetch(
        `/api/parse-pdf?title=${encodeURIComponent(title.trim())}`
      );
      const data = await res.json();
      if (res.ok && data.metadata) {
        const m = data.metadata;
        if (m.authors) {
          setAuthors(Array.isArray(m.authors) ? m.authors.filter(Boolean).join(", ") : m.authors);
        }
        if (m.year) setYear(String(m.year));
        if (m.venue) setVenue(m.venue);
        if (m.doi) setDoi(m.doi);
        if (m.arxivId) setArxivId(m.arxivId);
        setSearchMsg("已自动补全论文信息");

        // 自动尝试下载 PDF
        if ((m.doi || m.arxivId) && !pdfPath) {
          tryDownloadPdf(m.doi, m.arxivId);
        }
      } else {
        setSearchMsg("未找到匹配的论文");
      }
    } catch {
      setSearchMsg("查询失败，请稍后重试");
    } finally {
      setSearching(false);
    }
  }

  async function tryDownloadPdf(paperDoi?: string, paperArxivId?: string) {
    if (!paperDoi && !paperArxivId) return;
    setDownloading(true);
    setSearchMsg((prev) => prev + "，正在尝试下载 PDF...");
    try {
      const res = await fetch("/api/download-paper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi: paperDoi, arxivId: paperArxivId }),
      });
      const data = await res.json();
      if (res.ok && data.pdfPath) {
        setPdfPath(data.pdfPath);
        const sizeKB = Math.round(data.size / 1024);
        setSearchMsg(`已自动补全并下载 PDF (${sizeKB}KB, 来源: ${data.source})`);
      } else {
        setSearchMsg("已自动补全论文信息（PDF 未找到开放获取版本）");
      }
    } catch {
      setSearchMsg("已自动补全论文信息（PDF 下载失败）");
    } finally {
      setDownloading(false);
      setTimeout(() => setSearchMsg(""), 6000);
    }
  }

  async function handleSubmit(force = false) {
    if (!title.trim()) return;
    setSubmitting(true);

    try {
      const result = await addPaper({
        title: title.trim(),
        authors: authors.trim(),
        year: year ? parseInt(year, 10) : undefined,
        venue: venue.trim() || undefined,
        doi: doi.trim() || undefined,
        arxivId: arxivId.trim() || undefined,
        note: note.trim() || undefined,
        tags,
        pdfPath: pdfPath || undefined,
        forceAdd: force,
      });

      if (!result.success && result.matchedPaper) {
        setDedup({
          isDuplicate: true,
          confidence: (result as { confidence?: string }).confidence === "exact" ? "exact" : "high",
          matchedPaper: result.matchedPaper,
        });
        setDedupOpen(true);
        return;
      }

      if (result.success && "paper" in result) {
        router.push(`/papers/${(result as { paper: { id: string } }).paper.id}`);
      }
    } catch (err) {
      console.error("Submit failed:", err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-cal text-2xl text-charcoal">添加论文</h1>

      <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as string)}>
        <TabsList>
          <TabsTrigger value="pdf">上传 PDF</TabsTrigger>
          <TabsTrigger value="manual">手动填写</TabsTrigger>
          <TabsTrigger value="lookup">DOI / arXiv</TabsTrigger>
        </TabsList>

        <TabsContent value="pdf" className="mt-4">
          <FileUpload
            accept="application/pdf"
            selectedFile={pdfFile}
            uploading={uploading}
            onFileSelected={handlePdfUpload}
            onClear={() => {
              setPdfFile(null);
              setPdfPath("");
            }}
          />
        </TabsContent>

        <TabsContent value="lookup" className="mt-4">
          <div className="flex gap-2">
            <Input
              placeholder="输入 DOI 或 arXiv ID"
              value={lookupId}
              onChange={(e) => setLookupId(e.target.value)}
              className="flex-1"
            />
            <Button onClick={handleLookup} disabled={lookingUp}>
              {lookingUp && <Loader2 className="size-4 animate-spin" data-icon="inline-start" />}
              查询
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="manual" className="mt-4">
          <p className="text-sm text-mid-gray">请在下方直接填写论文信息。</p>
        </TabsContent>
      </Tabs>

      <div className="space-y-4 rounded-xl border border-border-gray bg-card p-4">
        <div className="space-y-1.5">
          <Label htmlFor="title">标题 *</Label>
          <div className="flex gap-2">
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="论文标题"
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleTitleSearch}
              disabled={searching || !title.trim() || title.trim().length < 10}
              className="shrink-0 h-9 px-3"
            >
              {searching ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Search className="size-4" />
              )}
              <span className="ml-1.5">自动补全</span>
            </Button>
          </div>
          {(searchMsg || downloading) && (
            <p className={`text-xs ${searchMsg.includes("已自动") ? "text-green-600" : "text-mid-gray"}`}>
              {downloading && <span className="inline-block mr-1 animate-spin">⏳</span>}
              {searchMsg}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="authors">作者</Label>
          <Input
            id="authors"
            value={authors}
            onChange={(e) => setAuthors(e.target.value)}
            placeholder="作者列表，用逗号分隔"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="year">年份</Label>
            <Input
              id="year"
              type="number"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="2024"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="venue">会议 / 期刊</Label>
            <Input
              id="venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. CVPR, Nature"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="doi">DOI</Label>
          <Input
            id="doi"
            value={doi}
            onChange={(e) => setDoi(e.target.value)}
            placeholder="10.xxxx/xxxxx"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="note">备注</Label>
          <Textarea
            id="note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="导师推荐、和课题相关、重点关注方法部分..."
            rows={3}
          />
        </div>

        <div className="space-y-1.5">
          <Label>标签</Label>
          <TagSelect value={tags} onChange={setTags} />
        </div>
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={() => router.back()}>
          取消
        </Button>
        <Button
          onClick={() => handleSubmit(forceAdd)}
          disabled={!title.trim() || submitting}
        >
          {submitting && <Loader2 className="size-4 animate-spin" data-icon="inline-start" />}
          提交
        </Button>
      </div>

      {dedup && (
        <PaperDedupAlert
          open={dedupOpen}
          onOpenChange={setDedupOpen}
          dedup={dedup}
          onForceAdd={() => {
            setDedupOpen(false);
            setForceAdd(true);
            handleSubmit(true);
          }}
        />
      )}
    </div>
  );
}
