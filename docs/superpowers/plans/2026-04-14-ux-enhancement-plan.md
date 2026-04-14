# UX Enhancement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Enhance the paper presentation management system with session auto-generation, improved paper/session interactions, PPT upload/download, schedule management, and statistics panel — all from a user-centric perspective.

**Architecture:** Server-first approach using Next.js 16 Server Components + Server Actions. All new features follow existing patterns: Prisma queries in page components, mutations via server actions with `revalidatePath`, client components only where interactivity is required (drag-drop, file upload, dropdown menus). No new dependencies except where noted.

**Tech Stack:** Next.js 16.2.3, React 19, Prisma 7 + SQLite, Tailwind CSS 4, shadcn/ui, lucide-react, @dnd-kit, iron-session

**Design Spec:** `docs/superpowers/specs/2026-04-14-system-ux-enhancement-design.md`

**IMPORTANT:** This project uses Next.js 16 which has breaking changes from earlier versions. Before writing code, check `node_modules/next/dist/docs/` for API differences. Follow existing code patterns in the repo (e.g., `params: Promise<{}>` in page components, server action syntax).

---

## File Map

### New Files
| File | Responsibility |
|------|---------------|
| `src/app/api/files/[...path]/route.ts` | File download/view service for PDF and PPT |
| `src/lib/auto-generate.ts` | Session auto-generation core logic |
| `src/components/ppt-upload.tsx` | Client component for PPT upload in session detail |
| `src/components/session-actions-menu.tsx` | Client dropdown menu for session card actions |
| `src/components/paper-edit-dialog.tsx` | Client dialog for editing paper info |

### Modified Files
| File | Changes |
|------|---------|
| `prisma/schema.prisma` | Add `note` field to Paper |
| `src/actions/papers.ts` | Update `addPaper` (abstract→note), add `updatePaper`, `deletePaper` |
| `src/actions/sessions.ts` | Add `updateSessionDate`, `deleteSession`, `claimPresentation` |
| `src/actions/schedule.ts` | Add `addToRotation`, `removeFromRotation`, `toggleRotationActive` |
| `src/actions/settings.ts` | Add `saveAutoGenConfig`, `triggerAutoGenerate` |
| `src/app/(dashboard)/papers/page.tsx` | Add back button |
| `src/app/(dashboard)/papers/new/page.tsx` | Replace abstract with note |
| `src/app/(dashboard)/papers/[id]/page.tsx` | Note display, file ops, admin actions, enhanced records |
| `src/app/(dashboard)/sessions/page.tsx` | Search, filter, dropdown menu, auto-gen trigger |
| `src/app/(dashboard)/sessions/[id]/page.tsx` | PPT upload/download, back button, claim button |
| `src/app/(dashboard)/schedule/page.tsx` | Overview cards, enhanced rotation data |
| `src/components/rotation-list.tsx` | Current highlight, last presentation, action menus |
| `src/app/(dashboard)/stats/page.tsx` | Time range, overview row, trend chart, click-through |
| `src/app/(dashboard)/admin/settings/page.tsx` | Auto-generation config section |

---

### Task 1: Database Migration — Add Paper.note Field

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Add note field to Paper model**

In `prisma/schema.prisma`, add the `note` field after `abstract`:

```prisma
model Paper {
  id         String   @id @default(cuid())
  title      String
  authors    String   @default("")
  doi        String?
  arxivId    String?
  venue      String?
  year       Int?
  abstract   String?
  note       String?
  tags       String   @default("[]")
  poolStatus String   @default("PENDING")
  pdfPath    String?
  addedById  String
  createdAt  DateTime @default(now())

  addedBy       User           @relation(fields: [addedById], references: [id])
  presentations Presentation[]
}
```

- [ ] **Step 2: Run migration**

```bash
cd /Users/sd3/Desktop/project/paper_presentation
npx prisma migrate dev --name add-paper-note
```

Expected: Migration created and applied, Prisma Client regenerated.

- [ ] **Step 3: Verify migration**

```bash
npx prisma studio
```

Open Prisma Studio, check Paper table has `note` column. Close studio.

- [ ] **Step 4: Commit**

```bash
git add prisma/schema.prisma prisma/migrations/
git commit -m "feat: add note field to Paper model"
```

---

### Task 2: File Service API Route

**Files:**
- Create: `src/app/api/files/[...path]/route.ts`

- [ ] **Step 1: Create the file service route**

```typescript
// src/app/api/files/[...path]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { readFile, stat } from "fs/promises";
import path from "path";
import { assertAuthenticated } from "@/lib/session";
import { UPLOAD_DIR } from "@/lib/upload";

const MIME_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".ppt": "application/vnd.ms-powerpoint",
  ".pptx":
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    await assertAuthenticated();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { path: segments } = await params;
  const relativePath = segments.join("/");

  // Prevent path traversal
  const absolutePath = path.resolve(UPLOAD_DIR, relativePath);
  if (!absolutePath.startsWith(path.resolve(UPLOAD_DIR))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const fileStat = await stat(absolutePath);
    if (!fileStat.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const ext = path.extname(absolutePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";
    const action = request.nextUrl.searchParams.get("action") || "view";
    const filename = path.basename(absolutePath);

    const disposition =
      action === "download"
        ? `attachment; filename="${encodeURIComponent(filename)}"`
        : "inline";

    const fileBuffer = await readFile(absolutePath);

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": disposition,
        "Content-Length": String(fileStat.size),
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
```

- [ ] **Step 2: Verify with dev server**

```bash
npm run dev
```

Test in browser: navigate to an existing uploaded PDF file path via `/api/files/YYYY/MM/filename.pdf`. Should display inline. Add `?action=download` to trigger download.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/files/
git commit -m "feat: add file service API for PDF/PPT download and view"
```

---

### Task 3: Paper Actions — Update addPaper, Add updatePaper & deletePaper

**Files:**
- Modify: `src/actions/papers.ts`

- [ ] **Step 1: Update addPaper to use note instead of abstract**

In `src/actions/papers.ts`, change the `addPaper` function's `data` parameter and DB call. Replace `abstract` with `note` in the parameter type and in the `prisma.paper.create` call:

```typescript
export async function addPaper(data: {
  title: string;
  authors?: string;
  doi?: string;
  arxivId?: string;
  venue?: string;
  year?: number;
  note?: string;
  tags?: string[];
  pdfPath?: string;
  forceAdd?: boolean;
}) {
```

In the `prisma.paper.create` call inside this function, replace `abstract: data.abstract || ""` with `note: data.note || null` and keep abstract as `null` (or remove it from the create data if it was there).

Find the existing `prisma.paper.create` data object and update:
- Remove: `abstract: data.abstract || ""`
- Add: `note: data.note || null`

- [ ] **Step 2: Add updatePaper action**

Append to `src/actions/papers.ts`:

```typescript
export async function updatePaper(
  paperId: string,
  data: {
    title?: string;
    authors?: string;
    doi?: string;
    venue?: string;
    year?: number;
    note?: string;
    tags?: string[];
  },
) {
  const user = await requireAdmin();

  const updateData: Record<string, unknown> = {};
  if (data.title !== undefined) updateData.title = data.title;
  if (data.authors !== undefined) updateData.authors = data.authors;
  if (data.doi !== undefined) updateData.doi = data.doi || null;
  if (data.venue !== undefined) updateData.venue = data.venue || null;
  if (data.year !== undefined) updateData.year = data.year || null;
  if (data.note !== undefined) updateData.note = data.note || null;
  if (data.tags !== undefined) updateData.tags = JSON.stringify(data.tags);

  const paper = await prisma.paper.update({
    where: { id: paperId },
    data: updateData,
  });

  revalidatePath(`/papers/${paperId}`);
  return { success: true, paper };
}
```

Add `requireAdmin` import from `@/lib/auth` if not already present, and `revalidatePath` from `next/cache`.

- [ ] **Step 3: Add deletePaper action**

Append to `src/actions/papers.ts`:

```typescript
export async function deletePaper(paperId: string) {
  await requireAdmin();

  // Delete associated presentations first
  await prisma.presentation.deleteMany({
    where: { paperId },
  });

  await prisma.paper.delete({
    where: { id: paperId },
  });

  revalidatePath("/papers");
  return { success: true };
}
```

- [ ] **Step 4: Verify compilation**

```bash
npm run dev
```

Check no TypeScript errors in terminal output.

- [ ] **Step 5: Commit**

```bash
git add src/actions/papers.ts
git commit -m "feat: update addPaper for note field, add updatePaper and deletePaper actions"
```

---

### Task 4: Paper Pool & Add Paper — UI Changes

**Files:**
- Modify: `src/app/(dashboard)/papers/page.tsx`
- Modify: `src/app/(dashboard)/papers/new/page.tsx`

- [ ] **Step 1: Add back button to paper list page**

In `src/app/(dashboard)/papers/page.tsx`, add a `Link` import (already imported) and insert a back button before the title. Replace the existing header `<div>`:

Find:
```tsx
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-2xl text-charcoal">论文池</h1>
```

Replace with:
```tsx
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-sm text-mid-gray hover:text-charcoal hover:bg-light-gray transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            仪表盘
          </Link>
          <h1 className="font-cal text-2xl text-charcoal">论文池</h1>
        </div>
```

Add `ArrowLeft` to the lucide-react import at the top. Close the extra `</div>` properly — the existing closing tag for the flex container stays.

- [ ] **Step 2: Replace abstract with note in add paper form**

In `src/app/(dashboard)/papers/new/page.tsx`:

1. Rename state: `const [abstract, setAbstract] = useState("")` → `const [note, setNote] = useState("")`

2. In `handlePdfUpload`, remove the line `if (m.abstract) setAbstract(m.abstract);`

3. In `handleLookup`, remove the line `if (m.abstract) setAbstract(m.abstract);`

4. In `handleSubmit`, change `abstract: abstract.trim() || undefined` to `note: note.trim() || undefined`

5. In the JSX, replace the abstract textarea block:

Find:
```tsx
        <div className="space-y-1.5">
          <Label htmlFor="abstract">摘要</Label>
          <Textarea
            id="abstract"
            value={abstract}
            onChange={(e) => setAbstract(e.target.value)}
            placeholder="论文摘要"
            rows={4}
          />
        </div>
```

Replace with:
```tsx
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
```

- [ ] **Step 3: Verify in browser**

Navigate to `/papers` — back button visible. Navigate to `/papers/new` — "备注" field present, no "摘要" field.

- [ ] **Step 4: Commit**

```bash
git add src/app/(dashboard)/papers/page.tsx src/app/(dashboard)/papers/new/page.tsx
git commit -m "feat: add back button to paper list, replace abstract with note in add form"
```

---

### Task 5: Paper Detail Page — Note, File Ops, Admin Actions

**Files:**
- Modify: `src/app/(dashboard)/papers/[id]/page.tsx`
- Create: `src/components/paper-edit-dialog.tsx`

- [ ] **Step 1: Create paper edit dialog component**

```typescript
// src/components/paper-edit-dialog.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TagSelect } from "@/components/tag-select";
import { updatePaper } from "@/actions/papers";

interface PaperEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paper: {
    id: string;
    title: string;
    authors: string;
    doi: string | null;
    venue: string | null;
    year: number | null;
    note: string | null;
    tags: string[];
  };
}

export function PaperEditDialog({
  open,
  onOpenChange,
  paper,
}: PaperEditDialogProps) {
  const router = useRouter();
  const [title, setTitle] = useState(paper.title);
  const [authors, setAuthors] = useState(paper.authors);
  const [doi, setDoi] = useState(paper.doi ?? "");
  const [venue, setVenue] = useState(paper.venue ?? "");
  const [year, setYear] = useState(paper.year ? String(paper.year) : "");
  const [note, setNote] = useState(paper.note ?? "");
  const [tags, setTags] = useState<string[]>(paper.tags);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await updatePaper(paper.id, {
        title: title.trim(),
        authors: authors.trim(),
        doi: doi.trim() || undefined,
        venue: venue.trim() || undefined,
        year: year ? parseInt(year, 10) : undefined,
        note: note.trim() || undefined,
        tags,
      });
      onOpenChange(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle>编辑论文信息</AlertDialogTitle>
        </AlertDialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-1.5">
            <Label>标题</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>作者</Label>
            <Input value={authors} onChange={(e) => setAuthors(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>年份</Label>
              <Input type="number" value={year} onChange={(e) => setYear(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>会议/期刊</Label>
              <Input value={venue} onChange={(e) => setVenue(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>DOI</Label>
            <Input value={doi} onChange={(e) => setDoi(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>备注</Label>
            <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label>标签</Label>
            <TagSelect value={tags} onChange={setTags} />
          </div>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          <AlertDialogAction onClick={handleSave} disabled={saving || !title.trim()}>
            {saving ? "保存中..." : "保存"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
```

- [ ] **Step 2: Create a client wrapper for the paper detail admin section**

We need a client component to handle the edit dialog and delete confirmation. Create a small wrapper. Add this to the bottom of `src/components/paper-edit-dialog.tsx` (same file, second export):

```typescript
export function PaperAdminActions({
  paper,
  showRecommend,
}: {
  paper: {
    id: string;
    title: string;
    authors: string;
    doi: string | null;
    venue: string | null;
    year: number | null;
    note: string | null;
    tags: string[];
    poolStatus: string;
  };
  showRecommend: boolean;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      const { deletePaper } = await import("@/actions/papers");
      await deletePaper(paper.id);
      router.push("/papers");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRecommend() {
    const { updatePaperStatus } = await import("@/actions/papers");
    await updatePaperStatus(paper.id, "RECOMMENDED");
    router.refresh();
  }

  return (
    <>
      <div className="rounded-xl bg-card p-4 shadow-card">
        <h2 className="font-cal mb-3 text-sm text-charcoal">管理员操作</h2>
        <div className="flex flex-wrap gap-2">
          {showRecommend && (
            <Button variant="outline" size="sm" onClick={handleRecommend}>
              <Star className="size-4" />
              标记推荐
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil className="size-4" />
            编辑信息
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            onClick={() => setDeleteConfirm(true)}
          >
            <Trash2 className="size-4" />
            删除论文
          </Button>
        </div>
      </div>

      <PaperEditDialog open={editOpen} onOpenChange={setEditOpen} paper={paper} />

      <AlertDialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除论文？</AlertDialogTitle>
          </AlertDialogHeader>
          <p className="text-sm text-muted-foreground">
            删除后将同时移除所有关联的汇报记录，此操作不可撤销。
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={deleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleting ? "删除中..." : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

Add these imports to the top of the file:
```typescript
import { Button } from "@/components/ui/button";
import { Star, Pencil, Trash2 } from "lucide-react";
```

- [ ] **Step 3: Rewrite paper detail page**

Rewrite `src/app/(dashboard)/papers/[id]/page.tsx` to add note display, file operations, enhanced admin section, and improved presentation records:

```typescript
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, User, FileText, Download, ExternalLink } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PaperAdminActions } from "@/components/paper-edit-dialog";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "outline" | "default" | "secondary" }
> = {
  PENDING: { label: "待汇报", variant: "outline" },
  RECOMMENDED: { label: "推荐", variant: "default" },
  CLAIMED: { label: "已认领", variant: "secondary" },
  PRESENTED: { label: "已汇报", variant: "secondary" },
};

export default async function PaperDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireAuth();
  const { id } = await params;

  const paper = await prisma.paper.findUnique({
    where: { id },
    include: {
      addedBy: true,
      presentations: {
        include: {
          presenter: true,
          session: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!paper) notFound();

  let tags: string[] = [];
  try {
    tags = JSON.parse(paper.tags);
  } catch {
    /* ignore */
  }

  const status = STATUS_MAP[paper.poolStatus] ?? STATUS_MAP.PENDING;
  const isAdmin = user.role === "ADMIN";

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/papers"
        className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-mid-gray hover:text-charcoal hover:bg-light-gray transition-colors"
      >
        <ArrowLeft className="size-4" />
        返回论文池
      </Link>

      <div className="rounded-xl bg-card p-6 shadow-card">
        <div className="mb-4 flex items-start justify-between gap-3">
          <h1 className="font-cal text-xl text-charcoal leading-snug">
            {paper.title}
          </h1>
          <Badge variant={status.variant} className="shrink-0">
            {status.label}
          </Badge>
        </div>

        {paper.authors && (
          <p className="text-mid-gray mb-4 text-sm">{paper.authors}</p>
        )}

        <div className="mb-4 flex flex-wrap gap-4 text-sm text-mid-gray">
          {paper.venue && (
            <span className="flex items-center gap-1">
              <Calendar className="size-3.5" />
              {paper.venue}
            </span>
          )}
          {paper.year && <span>{paper.year}</span>}
          {paper.doi && (
            <span className="text-link-blue">DOI: {paper.doi}</span>
          )}
          {paper.arxivId && (
            <span className="text-link-blue">arXiv: {paper.arxivId}</span>
          )}
        </div>

        {tags.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Note display */}
        {paper.note && (
          <div className="mb-4 rounded-lg bg-amber-50 border border-amber-200 p-3">
            <span className="text-xs font-semibold text-amber-800">备注</span>
            <p className="mt-1 text-sm text-amber-900">{paper.note}</p>
          </div>
        )}

        {/* File operations */}
        {paper.pdfPath && (
          <div className="mb-4 rounded-lg bg-muted/50 p-4">
            <p className="text-sm font-medium mb-3">文件</p>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" asChild>
                <a
                  href={`/api/files/${paper.pdfPath}?action=view`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-3.5" />
                  在线查看 PDF
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href={`/api/files/${paper.pdfPath}?action=download`}>
                  <Download className="size-3.5" />
                  下载 PDF
                </a>
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 border-t pt-4 text-xs text-mid-gray">
          <User className="size-3.5" />
          <span>
            由 {paper.addedBy.name} 添加于{" "}
            {paper.createdAt.toLocaleDateString("zh-CN")}
          </span>
        </div>
      </div>

      {/* Admin actions */}
      {isAdmin && (
        <PaperAdminActions
          paper={{
            id: paper.id,
            title: paper.title,
            authors: paper.authors,
            doi: paper.doi,
            venue: paper.venue,
            year: paper.year,
            note: paper.note,
            tags,
            poolStatus: paper.poolStatus,
          }}
          showRecommend={paper.poolStatus === "PENDING"}
        />
      )}

      {/* Presentation records */}
      <div className="rounded-xl bg-card p-4 shadow-card">
        <h2 className="font-cal mb-3 text-sm text-charcoal">汇报记录</h2>
        {paper.presentations.length === 0 ? (
          <p className="text-sm text-mid-gray">暂无汇报记录</p>
        ) : (
          <div className="space-y-3">
            {paper.presentations.map((pres: typeof paper.presentations[number]) => (
              <div
                key={pres.id}
                className="flex items-center justify-between rounded-lg border border-border-gray p-3"
              >
                <div>
                  <p className="text-sm font-medium text-charcoal">
                    {pres.presenter.name}
                  </p>
                  <p className="text-xs text-mid-gray">
                    {pres.session.date.toLocaleDateString("zh-CN")} · 第{" "}
                    {pres.session.weekNumber} 周
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {pres.pptPath && (
                    <Button variant="ghost" size="sm" asChild>
                      <a href={`/api/files/${pres.pptPath}?action=download`}>
                        <Download className="size-3.5" />
                        PPT
                      </a>
                    </Button>
                  )}
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/sessions/${pres.sessionId}`}>
                      查看组会 →
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify in browser**

Navigate to a paper detail page. Check: back button, note display (if exists), PDF download/view buttons (if PDF uploaded), admin actions (edit dialog, delete confirmation), presentation records with PPT download and session link.

- [ ] **Step 5: Commit**

```bash
git add src/components/paper-edit-dialog.tsx src/app/(dashboard)/papers/[id]/page.tsx
git commit -m "feat: enhance paper detail with note, file ops, admin actions"
```

---

### Task 6: Session Detail — PPT Upload/Download/Replace

**Files:**
- Create: `src/components/ppt-upload.tsx`
- Modify: `src/app/(dashboard)/sessions/[id]/page.tsx`

- [ ] **Step 1: Create PPT upload client component**

```typescript
// src/components/ppt-upload.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, Download, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { uploadPpt } from "@/actions/sessions";

interface PptUploadProps {
  presentationId: string;
  pptPath: string | null;
  canUpload: boolean;
  sessionCompleted: boolean;
}

export function PptUpload({
  presentationId,
  pptPath,
  canUpload,
  sessionCompleted,
}: PptUploadProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await uploadPpt(presentationId, data.path);
      setReplacing(false);
      router.refresh();
    } catch (err) {
      console.error("PPT upload failed:", err);
    } finally {
      setUploading(false);
    }
  }

  // Already uploaded — show file info + download/replace
  if (pptPath && !replacing) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="size-5 text-green-600" />
            <div>
              <p className="text-sm font-medium text-green-800">PPT 已上传</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href={`/api/files/${pptPath}?action=download`}>
                <Download className="size-3.5" />
                下载
              </a>
            </Button>
            {canUpload && !sessionCompleted && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReplacing(true)}
              >
                <RefreshCw className="size-3.5" />
                替换
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Cannot upload
  if (!canUpload || sessionCompleted) {
    if (sessionCompleted && pptPath) {
      // Completed but has PPT — show download only (handled above)
      return null;
    }
    return (
      <div className="rounded-lg border-2 border-dashed border-muted p-4 text-center opacity-50">
        <p className="text-sm text-muted-foreground">
          {sessionCompleted ? "组会已完成" : "请先分配论文，再上传 PPT"}
        </p>
      </div>
    );
  }

  // Upload area
  return (
    <div className="relative rounded-lg border-2 border-dashed border-muted p-6 text-center hover:border-muted-foreground/50 transition-colors">
      {uploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">上传中...</p>
        </div>
      ) : (
        <>
          <Upload className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">上传汇报 PPT</p>
          <p className="text-xs text-muted-foreground">
            支持 .ppt, .pptx，最大 50MB
          </p>
          {replacing && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setReplacing(false)}
            >
              取消替换
            </Button>
          )}
        </>
      )}
      <input
        type="file"
        accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        disabled={uploading}
      />
    </div>
  );
}
```

- [ ] **Step 2: Rewrite session detail page**

Rewrite `src/app/(dashboard)/sessions/[id]/page.tsx` to add back button, PPT upload component, and claim functionality:

```typescript
import { notFound } from "next/navigation";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle,
  Presentation,
} from "lucide-react";
import { PptUpload } from "@/components/ppt-upload";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  SCHEDULED: { label: "已排期", variant: "outline" },
  COMPLETED: { label: "已完成", variant: "default" },
  CANCELLED: { label: "已取消", variant: "secondary" },
};

export default async function SessionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requireAuth();

  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      presentations: {
        orderBy: { order: "asc" },
        include: {
          presenter: { select: { id: true, name: true } },
          paper: { select: { id: true, title: true } },
        },
      },
    },
  });

  if (!session) notFound();

  const availablePapers =
    session.status === "SCHEDULED"
      ? await prisma.paper.findMany({
          where: { poolStatus: { in: ["PENDING", "RECOMMENDED"] } },
          select: { id: true, title: true, authors: true },
          orderBy: { createdAt: "desc" },
        })
      : [];

  const allMembers = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const statusInfo = statusMap[session.status] ?? {
    label: session.status,
    variant: "outline" as const,
  };

  async function assignPaper(formData: FormData) {
    "use server";
    const presentationId = formData.get("presentationId") as string;
    const paperId = formData.get("paperId") as string;
    if (!presentationId || !paperId) return;

    await prisma.presentation.update({
      where: { id: presentationId },
      data: { paperId },
    });

    await prisma.paper.update({
      where: { id: paperId },
      data: { poolStatus: "PRESENTING" },
    });

    revalidatePath(`/sessions/${id}`);
  }

  async function changePresenter(formData: FormData) {
    "use server";
    const presentationId = formData.get("presentationId") as string;
    const newPresenterId = formData.get("newPresenterId") as string;
    if (!presentationId || !newPresenterId) return;

    await prisma.presentation.update({
      where: { id: presentationId },
      data: { presenterId: newPresenterId },
    });

    revalidatePath(`/sessions/${id}`);
  }

  async function markCompleted() {
    "use server";
    await prisma.session.update({
      where: { id },
      data: { status: "COMPLETED" },
    });

    const presentations = await prisma.presentation.findMany({
      where: { sessionId: id, paperId: { not: null } },
      select: { paperId: true },
    });

    const paperIds = presentations
      .map((p) => p.paperId)
      .filter((pid): pid is string => pid !== null);

    if (paperIds.length > 0) {
      await prisma.paper.updateMany({
        where: { id: { in: paperIds } },
        data: { poolStatus: "PRESENTED" },
      });
    }

    revalidatePath(`/sessions/${id}`);
  }

  async function claimPresentation(formData: FormData) {
    "use server";
    const presentationId = formData.get("presentationId") as string;
    if (!presentationId) return;

    const { userId } = await (await import("@/lib/session")).getSession();
    if (!userId) return;

    await prisma.presentation.update({
      where: { id: presentationId },
      data: { presenterId: userId },
    });

    revalidatePath(`/sessions/${id}`);
  }

  const isAdmin = user.role === "ADMIN";
  const isCompleted = session.status === "COMPLETED";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/sessions"
            className="inline-flex items-center gap-1.5 mb-2 rounded-md px-3 py-1.5 text-sm text-mid-gray hover:text-charcoal hover:bg-light-gray transition-colors"
          >
            <ArrowLeft className="size-4" />
            返回组会列表
          </Link>
          <h1 className="font-cal text-2xl font-bold">
            第{session.weekNumber}周组会
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {session.date.toLocaleDateString("zh-CN", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          {isAdmin && session.status === "SCHEDULED" && (
            <form action={markCompleted}>
              <Button type="submit" size="sm">
                <CheckCircle className="size-4" />
                标记完成
              </Button>
            </form>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {session.presentations.map((p) => {
          const canUpload =
            isAdmin || p.presenter.id === user.id;
          const hasPaper = !!p.paper;

          return (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Presentation className="size-4" />
                    汇报 {p.order}
                  </CardTitle>
                  {/* Change presenter - admin only, scheduled only */}
                  {isAdmin && !isCompleted && (
                    <form action={changePresenter} className="flex items-center gap-1">
                      <input type="hidden" name="presentationId" value={p.id} />
                      <select
                        name="newPresenterId"
                        defaultValue={p.presenter.id}
                        className="rounded-md border bg-background px-2 py-1 text-xs"
                      >
                        {allMembers.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name}
                          </option>
                        ))}
                      </select>
                      <Button type="submit" variant="ghost" size="sm" className="text-xs h-7 px-2">
                        更换
                      </Button>
                    </form>
                  )}
                </div>
                <CardDescription>汇报人：{p.presenter.name}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Paper assignment */}
                {p.paper ? (
                  <Link
                    href={`/papers/${p.paper.id}`}
                    className="block rounded-md bg-muted/50 p-3 hover:bg-muted transition-colors"
                  >
                    <p className="text-sm font-medium">{p.paper.title}</p>
                  </Link>
                ) : session.status === "SCHEDULED" ? (
                  <form action={assignPaper} className="space-y-2">
                    <input type="hidden" name="presentationId" value={p.id} />
                    <select
                      name="paperId"
                      className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                      required
                    >
                      <option value="">选择论文...</option>
                      {availablePapers.map((paper) => (
                        <option key={paper.id} value={paper.id}>
                          {paper.title}
                        </option>
                      ))}
                    </select>
                    <Button type="submit" size="sm" variant="outline">
                      分配论文
                    </Button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">未选择论文</p>
                )}

                {/* PPT Upload/Download */}
                <PptUpload
                  presentationId={p.id}
                  pptPath={p.pptPath}
                  canUpload={canUpload && hasPaper}
                  sessionCompleted={isCompleted}
                />

                {p.note && (
                  <div className="text-sm text-muted-foreground">
                    <span className="font-medium">备注：</span>
                    {p.note}
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {session.presentations.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          暂无汇报安排
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify in browser**

Navigate to a session detail page. Check: back button, PPT upload area (if paper assigned), presenter change dropdown (admin), paper click links to detail.

- [ ] **Step 4: Commit**

```bash
git add src/components/ppt-upload.tsx src/app/(dashboard)/sessions/[id]/page.tsx
git commit -m "feat: add PPT upload/download/replace to session detail page"
```

---

### Task 7: Auto-Generation Logic + Admin Settings

**Files:**
- Create: `src/lib/auto-generate.ts`
- Modify: `src/actions/settings.ts`
- Modify: `src/app/(dashboard)/admin/settings/page.tsx`

- [ ] **Step 1: Create auto-generation core logic**

```typescript
// src/lib/auto-generate.ts
import { prisma } from "@/lib/prisma";
import { getWeekNumber } from "@/lib/utils";

interface AutoGenConfig {
  enabled: boolean;
  day: number; // 0-6 (Sunday-Saturday)
  time: string; // "HH:mm"
  advanceWeeks: number;
  papersCount: number;
  semesterStart: string; // "YYYY-MM-DD"
  semesterEnd: string; // "YYYY-MM-DD"
}

export async function getAutoGenConfig(): Promise<AutoGenConfig> {
  const configs = await prisma.systemConfig.findMany({
    where: {
      key: {
        in: [
          "session_auto_enabled",
          "session_auto_day",
          "session_auto_time",
          "session_auto_advance_weeks",
          "session_auto_papers_count",
          "semester_start",
          "semester_end",
        ],
      },
    },
  });

  const map = new Map(configs.map((c) => [c.key, c.value]));

  return {
    enabled: map.get("session_auto_enabled") === "true",
    day: parseInt(map.get("session_auto_day") ?? "3", 10),
    time: map.get("session_auto_time") ?? "14:00",
    advanceWeeks: parseInt(map.get("session_auto_advance_weeks") ?? "4", 10),
    papersCount: parseInt(map.get("session_auto_papers_count") ?? "2", 10),
    semesterStart: map.get("semester_start") ?? "",
    semesterEnd: map.get("semester_end") ?? "",
  };
}

/**
 * Get all dates (as YYYY-MM-DD) for a specific weekday within a date range.
 */
function getWeekdayDates(
  start: Date,
  end: Date,
  targetDay: number,
): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);

  // Move to the first occurrence of targetDay
  while (current.getDay() !== targetDay) {
    current.setDate(current.getDate() + 1);
  }

  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 7);
  }

  return dates;
}

/**
 * Determine the next presenter from the active rotation list.
 * Looks at the last created session's presenter to find position in rotation.
 */
async function getNextPresenterForAutoGen(): Promise<string | null> {
  const activeMembers = await prisma.rotationOrder.findMany({
    where: { isActive: true, user: { status: "ACTIVE" } },
    orderBy: { order: "asc" },
    select: { userId: true },
  });

  if (activeMembers.length === 0) return null;

  // Find the last session's presenter (by date desc)
  const lastPresentation = await prisma.presentation.findFirst({
    orderBy: { session: { date: "desc" } },
    select: { presenterId: true },
  });

  if (!lastPresentation) {
    return activeMembers[0].userId;
  }

  const lastIdx = activeMembers.findIndex(
    (m) => m.userId === lastPresentation.presenterId,
  );

  if (lastIdx === -1) {
    return activeMembers[0].userId;
  }

  const nextIdx = (lastIdx + 1) % activeMembers.length;
  return activeMembers[nextIdx].userId;
}

/**
 * Auto-generate sessions for missing dates within the advance window.
 * Called when visiting the sessions list page.
 */
export async function autoGenerateSessions(): Promise<number> {
  const config = await getAutoGenConfig();
  if (!config.enabled || !config.semesterStart || !config.semesterEnd) {
    return 0;
  }

  const semesterStart = new Date(config.semesterStart);
  const semesterEnd = new Date(config.semesterEnd);
  const now = new Date();

  // Calculate the advance window end
  const windowEnd = new Date(now);
  windowEnd.setDate(windowEnd.getDate() + config.advanceWeeks * 7);

  // The effective end is the earlier of windowEnd and semesterEnd
  const effectiveEnd = windowEnd < semesterEnd ? windowEnd : semesterEnd;
  // The effective start is the later of now and semesterStart
  const effectiveStart = now > semesterStart ? now : semesterStart;

  if (effectiveStart >= effectiveEnd) return 0;

  // Get all target dates in the window
  const targetDates = getWeekdayDates(effectiveStart, effectiveEnd, config.day);

  if (targetDates.length === 0) return 0;

  // Get existing sessions in this range to avoid duplicates
  const existingSessions = await prisma.session.findMany({
    where: {
      date: {
        gte: effectiveStart,
        lte: effectiveEnd,
      },
    },
    select: { date: true },
  });

  const existingDateSet = new Set(
    existingSessions.map((s) => s.date.toISOString().split("T")[0]),
  );

  let created = 0;

  for (const date of targetDates) {
    const dateStr = date.toISOString().split("T")[0];
    if (existingDateSet.has(dateStr)) continue;

    const presenterId = await getNextPresenterForAutoGen();
    if (!presenterId) break;

    const weekNumber = getWeekNumber(date);

    // Create session with N presentations, all assigned to the same presenter
    await prisma.session.create({
      data: {
        date,
        weekNumber,
        status: "SCHEDULED",
        presentations: {
          create: Array.from({ length: config.papersCount }, (_, i) => ({
            presenterId,
            order: i + 1,
          })),
        },
      },
    });

    created++;
  }

  return created;
}
```

- [ ] **Step 2: Add settings actions**

Append to `src/actions/settings.ts`:

```typescript
export async function saveAutoGenConfig(data: {
  enabled: boolean;
  day: string;
  time: string;
  advanceWeeks: string;
  papersCount: string;
  semesterStart: string;
  semesterEnd: string;
}) {
  await requireAdmin();

  const pairs: [string, string][] = [
    ["session_auto_enabled", String(data.enabled)],
    ["session_auto_day", data.day],
    ["session_auto_time", data.time],
    ["session_auto_advance_weeks", data.advanceWeeks],
    ["session_auto_papers_count", data.papersCount],
    ["semester_start", data.semesterStart],
    ["semester_end", data.semesterEnd],
  ];

  for (const [key, value] of pairs) {
    await prisma.systemConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function triggerAutoGenerate() {
  await requireAdmin();
  const { autoGenerateSessions } = await import("@/lib/auto-generate");
  const count = await autoGenerateSessions();
  revalidatePath("/sessions");
  return { success: true, count };
}
```

Add these imports at the top of `src/actions/settings.ts` if not present:
```typescript
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
```

- [ ] **Step 3: Add auto-generation config UI to admin settings**

In `src/app/(dashboard)/admin/settings/page.tsx`, add a new Card section for auto-generation between the existing "组会时间" card and "访客链接" card. This requires reading the current config values and adding form fields.

Add import at top:
```typescript
import { saveAutoGenConfig, triggerAutoGenerate } from "@/actions/settings";
```

In the data fetching section at the top of the component, add:
```typescript
const autoGenConfigs = await prisma.systemConfig.findMany({
  where: {
    key: {
      startsWith: "session_auto_",
    },
  },
});
const semesterConfigs = await prisma.systemConfig.findMany({
  where: {
    key: { in: ["semester_start", "semester_end"] },
  },
});
const autoGen = new Map(
  [...autoGenConfigs, ...semesterConfigs].map((c) => [c.key, c.value]),
);
```

Then add this new Card JSX after the "组会时间" card:

```tsx
{/* 组会自动生成 */}
<Card>
  <CardHeader>
    <CardTitle>组会自动生成</CardTitle>
  </CardHeader>
  <CardContent>
    <form
      action={async (formData: FormData) => {
        "use server";
        await saveAutoGenConfig({
          enabled: formData.get("enabled") === "on",
          day: formData.get("day") as string,
          time: formData.get("time") as string,
          advanceWeeks: formData.get("advanceWeeks") as string,
          papersCount: formData.get("papersCount") as string,
          semesterStart: formData.get("semesterStart") as string,
          semesterEnd: formData.get("semesterEnd") as string,
        });
      }}
      className="space-y-4"
    >
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="enabled"
          name="enabled"
          defaultChecked={autoGen.get("session_auto_enabled") === "true"}
          className="size-4"
        />
        <Label htmlFor="enabled">启用自动生成</Label>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="autoDay">每周几开会</Label>
          <select
            id="autoDay"
            name="day"
            defaultValue={autoGen.get("session_auto_day") ?? "3"}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {weekdays.map((label, i) => (
              <option key={i} value={String(i)}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="autoTime">开会时间</Label>
          <Input
            id="autoTime"
            name="time"
            type="time"
            defaultValue={autoGen.get("session_auto_time") ?? "14:00"}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="advanceWeeks">提前生成周数</Label>
          <select
            id="advanceWeeks"
            name="advanceWeeks"
            defaultValue={autoGen.get("session_auto_advance_weeks") ?? "4"}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={String(n)}>
                {n} 周
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="papersCount">每次汇报论文篇数</Label>
          <select
            id="papersCount"
            name="papersCount"
            defaultValue={autoGen.get("session_auto_papers_count") ?? "2"}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={String(n)}>
                {n} 篇
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="semesterStart">学期开始日期</Label>
          <Input
            id="semesterStart"
            name="semesterStart"
            type="date"
            defaultValue={autoGen.get("semester_start") ?? ""}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="semesterEnd">学期结束日期</Label>
          <Input
            id="semesterEnd"
            name="semesterEnd"
            type="date"
            defaultValue={autoGen.get("semester_end") ?? ""}
          />
        </div>
      </div>

      <div className="flex gap-3">
        <Button type="submit">保存设置</Button>
        <Button
          type="button"
          variant="outline"
          formAction={async () => {
            "use server";
            await triggerAutoGenerate();
          }}
        >
          立即生成
        </Button>
      </div>
    </form>
  </CardContent>
</Card>
```

- [ ] **Step 4: Verify in browser**

Navigate to `/admin/settings`. Check the new "组会自动生成" section with all fields. Save settings. Click "立即生成". Navigate to `/sessions` to verify sessions were created.

- [ ] **Step 5: Commit**

```bash
git add src/lib/auto-generate.ts src/actions/settings.ts src/app/(dashboard)/admin/settings/page.tsx
git commit -m "feat: add session auto-generation with admin settings"
```

---

### Task 8: Session List — Search, Filter, Dropdown Menu, Auto-gen Trigger

**Files:**
- Create: `src/components/session-actions-menu.tsx`
- Modify: `src/app/(dashboard)/sessions/page.tsx`
- Modify: `src/actions/sessions.ts`

- [ ] **Step 1: Add session management actions**

Append to `src/actions/sessions.ts`:

```typescript
export async function updateSessionDate(
  sessionId: string,
  newDate: string,
) {
  await requireAdmin();
  const date = new Date(newDate);
  const weekNumber = getWeekNumber(date);

  await prisma.session.update({
    where: { id: sessionId },
    data: { date, weekNumber },
  });

  revalidatePath("/sessions");
  return { success: true };
}

export async function deleteSession(sessionId: string) {
  await requireAdmin();

  // Restore paper statuses
  const presentations = await prisma.presentation.findMany({
    where: { sessionId, paperId: { not: null } },
    select: { paperId: true },
  });
  const paperIds = presentations
    .map((p) => p.paperId)
    .filter((id): id is string => id !== null);

  if (paperIds.length > 0) {
    await prisma.paper.updateMany({
      where: { id: { in: paperIds }, poolStatus: "PRESENTING" },
      data: { poolStatus: "PENDING" },
    });
  }

  await prisma.presentation.deleteMany({ where: { sessionId } });
  await prisma.session.delete({ where: { id: sessionId } });

  revalidatePath("/sessions");
  return { success: true };
}
```

Add imports at top of `src/actions/sessions.ts` if not present:
```typescript
import { requireAdmin } from "@/lib/auth";
import { getWeekNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";
```

- [ ] **Step 2: Create session actions menu component**

```typescript
// src/components/session-actions-menu.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  updateSessionDate,
  deleteSession,
  completeSession,
} from "@/actions/sessions";

interface SessionActionsMenuProps {
  sessionId: string;
  currentDate: string; // ISO date string
  status: string;
}

export function SessionActionsMenu({
  sessionId,
  currentDate,
  status,
}: SessionActionsMenuProps) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [newDate, setNewDate] = useState(currentDate.split("T")[0]);
  const [saving, setSaving] = useState(false);

  async function handleDateSave() {
    setSaving(true);
    try {
      await updateSessionDate(sessionId, newDate);
      setEditOpen(false);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await deleteSession(sessionId);
      router.refresh();
    } finally {
      setSaving(false);
      setDeleteOpen(false);
    }
  }

  async function handleComplete() {
    await completeSession(sessionId);
    router.refresh();
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-xs"
            className="size-7"
            onClick={(e) => e.preventDefault()}
          >
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={(e) => {
              e.preventDefault();
              setEditOpen(true);
            }}
          >
            编辑日期
          </DropdownMenuItem>
          {status === "SCHEDULED" && (
            <DropdownMenuItem
              onClick={(e) => {
                e.preventDefault();
                handleComplete();
              }}
            >
              标记完成
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            className="text-destructive"
            onClick={(e) => {
              e.preventDefault();
              setDeleteOpen(true);
            }}
          >
            删除组会
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Edit date dialog */}
      <AlertDialog open={editOpen} onOpenChange={setEditOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>编辑组会日期</AlertDialogTitle>
          </AlertDialogHeader>
          <Input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={handleDateSave} disabled={saving}>
              {saving ? "保存中..." : "保存"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认删除此组会？</AlertDialogTitle>
          </AlertDialogHeader>
          <p className="text-sm text-muted-foreground">
            删除后所有关联的汇报记录将被移除，此操作不可撤销。
          </p>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={saving}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {saving ? "删除中..." : "确认删除"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
```

- [ ] **Step 3: Rewrite session list page**

Rewrite `src/app/(dashboard)/sessions/page.tsx` with search, filters, auto-generation trigger, and dropdown menus:

```typescript
import Link from "next/link";
import { Plus, Search, CalendarDays } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Presentation } from "lucide-react";
import { SessionActionsMenu } from "@/components/session-actions-menu";
import { autoGenerateSessions } from "@/lib/auto-generate";

const STATUS_FILTERS = [
  { value: "", label: "全部" },
  { value: "SCHEDULED", label: "已排期" },
  { value: "COMPLETED", label: "已完成" },
];

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  SCHEDULED: { label: "已排期", variant: "outline" },
  COMPLETED: { label: "已完成", variant: "default" },
};

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; member?: string }>;
}) {
  const user = await requireAuth();
  const params = await searchParams;
  const q = params.q ?? "";
  const status = params.status ?? "";
  const member = params.member ?? "";
  const isAdmin = user.role === "ADMIN";

  // Trigger auto-generation on page load
  await autoGenerateSessions();

  // Build query
  const where: Record<string, unknown> = {};
  if (status) {
    where.status = status;
  }

  const sessions = await prisma.session.findMany({
    where,
    orderBy: { date: "desc" },
    include: {
      presentations: {
        orderBy: { order: "asc" },
        include: {
          presenter: { select: { id: true, name: true } },
          paper: { select: { id: true, title: true } },
        },
      },
    },
  });

  // Client-side filtering for search and member (simpler than complex Prisma query)
  let filtered = sessions;
  if (q) {
    const query = q.toLowerCase();
    filtered = filtered.filter((s) =>
      s.presentations.some(
        (p) =>
          p.presenter.name.toLowerCase().includes(query) ||
          (p.paper?.title ?? "").toLowerCase().includes(query),
      ),
    );
  }
  if (member) {
    filtered = filtered.filter((s) =>
      s.presentations.some((p) => p.presenter.id === member),
    );
  }

  // Get all members for filter dropdown
  const allMembers = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-2xl font-bold">组会列表</h1>
        {isAdmin && (
          <Link
            href="/sessions/new"
            className="inline-flex items-center gap-2 rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white hover:opacity-70 transition-opacity"
          >
            <Plus className="size-4" />
            创建组会
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form className="relative flex-1" action="/sessions" method="get">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-mid-gray" />
          <Input
            name="q"
            placeholder="搜索成员、论文..."
            defaultValue={q}
            className="h-9 pl-8"
          />
          {status && <input type="hidden" name="status" value={status} />}
          {member && <input type="hidden" name="member" value={member} />}
        </form>

        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const isActive = status === f.value;
            return (
              <Link
                key={f.value}
                href={`/sessions?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(f.value ? { status: f.value } : {}),
                  ...(member ? { member } : {}),
                }).toString()}`}
                className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-charcoal text-white"
                    : "border border-border-gray bg-white text-charcoal hover:bg-light-gray"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>

        <select
          className="rounded-md border border-border-gray bg-white px-3 py-1.5 text-xs text-mid-gray"
          defaultValue={member}
          onChange={(e) => {
            const url = new URL(window.location.href);
            if (e.target.value) {
              url.searchParams.set("member", e.target.value);
            } else {
              url.searchParams.delete("member");
            }
            window.location.href = url.toString();
          }}
        >
          <option value="">所有成员</option>
          {allMembers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </div>

      {/* Session cards */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          暂无组会
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((session) => {
            const si = statusMap[session.status] ?? {
              label: session.status,
              variant: "outline" as const,
            };
            return (
              <Card
                key={session.id}
                className="shadow-card transition-shadow hover:shadow-md relative"
              >
                <Link href={`/sessions/${session.id}`} className="absolute inset-0 z-0" />
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="font-cal text-lg">
                      第{session.weekNumber}周组会
                    </CardTitle>
                    <div className="flex items-center gap-2 relative z-10">
                      <Badge variant={si.variant}>{si.label}</Badge>
                      {isAdmin && (
                        <SessionActionsMenu
                          sessionId={session.id}
                          currentDate={session.date.toISOString()}
                          status={session.status}
                        />
                      )}
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" />
                    {session.date.toLocaleDateString("zh-CN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      weekday: "short",
                    })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {session.presentations.map((p) => (
                    <div key={p.order} className="flex items-start gap-2 text-sm">
                      <Presentation className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <span className="font-medium">{p.presenter.name}</span>
                        <span className="ml-1.5 text-muted-foreground">
                          — {p.paper?.title ?? "待选论文"}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

Note: The member filter `<select>` uses `onChange` with `window.location`, which requires this part to be in a client component or handled differently. Since this is a server component, wrap the select in a small client helper or use a form-based approach. The simplest fix: change the select to be inside a form with auto-submit. For this plan, use a Link-based approach similar to the status filters, or make the page partially client-rendered. The implementer should decide the cleanest approach — the key requirement is that selecting a member reloads the page with the `member` query param.

- [ ] **Step 4: Verify in browser**

Navigate to `/sessions`. Check: search, status tabs, session cards with ⋮ menu (admin only), edit date dialog, delete confirmation. Verify auto-generated sessions appear if configured.

- [ ] **Step 5: Commit**

```bash
git add src/components/session-actions-menu.tsx src/app/(dashboard)/sessions/page.tsx src/actions/sessions.ts
git commit -m "feat: enhance session list with search, filters, and admin actions"
```

---

### Task 9: Schedule Management — Enhanced Rotation List

**Files:**
- Modify: `src/actions/schedule.ts`
- Modify: `src/components/rotation-list.tsx`
- Modify: `src/app/(dashboard)/schedule/page.tsx`

- [ ] **Step 1: Add schedule management actions**

Append to `src/actions/schedule.ts`:

```typescript
export async function addToRotation(userId: string) {
  await requireAdmin();

  const maxOrder = await prisma.rotationOrder.aggregate({
    _max: { order: true },
  });

  await prisma.rotationOrder.create({
    data: {
      userId,
      order: (maxOrder._max.order ?? 0) + 1,
      isActive: true,
    },
  });

  revalidatePath("/schedule");
  return { success: true };
}

export async function removeFromRotation(rotationId: string) {
  await requireAdmin();

  await prisma.rotationOrder.delete({
    where: { id: rotationId },
  });

  revalidatePath("/schedule");
  return { success: true };
}

export async function toggleRotationActive(
  rotationId: string,
  isActive: boolean,
) {
  await requireAdmin();

  await prisma.rotationOrder.update({
    where: { id: rotationId },
    data: { isActive },
  });

  revalidatePath("/schedule");
  return { success: true };
}
```

Add imports at top of `src/actions/schedule.ts`:
```typescript
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
```

- [ ] **Step 2: Enhance the rotation list component**

Rewrite `src/components/rotation-list.tsx` to add: current rotation highlight, last presentation date, action menus, add/remove buttons. This is a significant rewrite. The key additions:

- Accept new props: `nextPresenterId` (to highlight current), `lastPresentations` (map of userId → last date string), `isAdmin`
- Add ⋮ dropdown per member (pause/resume/remove/view detail)
- Show "当前轮次" label on the highlighted member
- Show last presentation date under each name
- Add "添加成员" and "重置顺序" buttons at top

The implementer should follow the existing dnd-kit pattern and extend `RotationItem` to include:
```typescript
interface RotationItem {
  id: string;
  userId: string;
  userName: string;
  order: number;
  userStatus: string;
  isActive: boolean;
  lastPresentation: string | null; // "YYYY-MM-DD · 第N周" or null
}
```

Key changes to the `SortableItem` component:
- Add blue border + "当前轮次" badge when `item.userId === nextPresenterId`
- Show `item.lastPresentation` under the name
- Add ⋮ `DropdownMenu` with pause/resume/remove/view actions
- Paused items render with `opacity-50`

Top of list: "添加成员" button triggers a dialog with available (non-rotation) members, "重置顺序" button with confirmation.

- [ ] **Step 3: Update schedule page to pass enhanced data**

In `src/app/(dashboard)/schedule/page.tsx`, query additional data:

```typescript
// After existing queries, add:
const { getNextPresenter } = await import("@/lib/rotation");
const nextPresenter = await getNextPresenter();

// Get ALL rotation members (including inactive) for display
const allRotationMembers = await prisma.rotationOrder.findMany({
  orderBy: { order: "asc" },
  include: {
    user: { select: { id: true, name: true, status: true } },
  },
});

// Get last presentation date for each user
const lastPresentations = await prisma.presentation.groupBy({
  by: ["presenterId"],
  _max: { createdAt: true },
});

// Get users NOT in rotation (for "add member" dialog)
const rotationUserIds = new Set(allRotationMembers.map((m) => m.userId));
const availableMembers = await prisma.user.findMany({
  where: {
    status: "ACTIVE",
    id: { notIn: Array.from(rotationUserIds) },
  },
  select: { id: true, name: true },
});

// Build rotation items with extra data
const rotationItems = allRotationMembers.map((m) => ({
  id: m.id,
  userId: m.userId,
  userName: m.user.name,
  order: m.order,
  userStatus: m.user.status,
  isActive: m.isActive,
  lastPresentation: null as string | null, // fill from query
}));

// Schedule overview stats
const activeCount = allRotationMembers.filter((m) => m.isActive && m.user.status === "ACTIVE").length;
const pausedCount = allRotationMembers.filter((m) => !m.isActive).length;
const nextSession = upcomingSessions[0] ?? null;
```

Add the overview cards to the right column before the upcoming sessions card:

```tsx
<Card>
  <CardHeader>
    <CardTitle className="flex items-center gap-2">
      <BarChart3 className="size-4" />
      排班概览
    </CardTitle>
  </CardHeader>
  <CardContent>
    <div className="grid grid-cols-2 gap-3">
      <div className="rounded-lg bg-muted/50 p-3 text-center">
        <p className="text-2xl font-bold">{activeCount}</p>
        <p className="text-xs text-muted-foreground">活跃成员</p>
      </div>
      <div className="rounded-lg bg-muted/50 p-3 text-center">
        <p className="text-2xl font-bold">{pausedCount}</p>
        <p className="text-xs text-muted-foreground">已暂停</p>
      </div>
      <div className="rounded-lg bg-muted/50 p-3 text-center">
        <p className="text-2xl font-bold text-blue-600">
          {nextPresenter?.user.name ?? "—"}
        </p>
        <p className="text-xs text-muted-foreground">下次汇报</p>
      </div>
      <div className="rounded-lg bg-muted/50 p-3 text-center">
        <p className="text-2xl font-bold">
          {nextSession
            ? nextSession.date.toLocaleDateString("zh-CN", { month: "short", day: "numeric" })
            : "—"}
        </p>
        <p className="text-xs text-muted-foreground">下次组会</p>
      </div>
    </div>
  </CardContent>
</Card>
```

Add `BarChart3` to the lucide-react import.

- [ ] **Step 4: Verify in browser**

Navigate to `/schedule`. Check: current rotation highlighted, last presentation dates shown, ⋮ menus work (pause/resume/remove), overview cards display correct counts, add member button.

- [ ] **Step 5: Commit**

```bash
git add src/actions/schedule.ts src/components/rotation-list.tsx src/app/(dashboard)/schedule/page.tsx
git commit -m "feat: enhance schedule page with overview, actions, and rotation highlight"
```

---

### Task 10: Statistics Panel — Full Enhancement

**Files:**
- Modify: `src/app/(dashboard)/stats/page.tsx`

- [ ] **Step 1: Rewrite stats page with all enhancements**

Rewrite `src/app/(dashboard)/stats/page.tsx` to add: time range filter, overview numbers, trend chart, click-through links.

```typescript
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getWeekNumber } from "@/lib/utils";

const RANGE_FILTERS = [
  { value: "semester", label: "本学期" },
  { value: "all", label: "全部" },
];

export default async function StatsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string; from?: string; to?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const range = params.range ?? "semester";

  // Get semester dates for filtering
  const semesterConfigs = await prisma.systemConfig.findMany({
    where: { key: { in: ["semester_start", "semester_end"] } },
  });
  const configMap = new Map(semesterConfigs.map((c) => [c.key, c.value]));
  const semesterStart = configMap.get("semester_start");
  const semesterEnd = configMap.get("semester_end");

  // Build date filter
  let dateFilter: { gte?: Date; lte?: Date } | undefined;
  if (range === "semester" && semesterStart && semesterEnd) {
    dateFilter = {
      gte: new Date(semesterStart),
      lte: new Date(semesterEnd),
    };
  } else if (range === "custom" && params.from && params.to) {
    dateFilter = {
      gte: new Date(params.from),
      lte: new Date(params.to),
    };
  }

  // Query data with optional date filter
  const paperWhere = dateFilter ? { createdAt: dateFilter } : {};
  const sessionWhere = dateFilter ? { date: dateFilter } : {};

  const [papers, sessions, presentations, activeMemberCount] =
    await Promise.all([
      prisma.paper.findMany({ where: paperWhere }),
      prisma.session.findMany({
        where: { ...sessionWhere, status: "COMPLETED" },
        include: { presentations: true },
      }),
      prisma.presentation.findMany({
        where: dateFilter
          ? { session: { date: dateFilter } }
          : {},
        include: { presenter: true, session: true },
      }),
      prisma.user.count({ where: { status: "ACTIVE" } }),
    ]);

  const totalPapers = papers.length;
  const totalSessions = sessions.length;
  const totalPresentations = presentations.length;
  const avgPerMember =
    activeMemberCount > 0
      ? (totalPresentations / activeMemberCount).toFixed(1)
      : "0";

  // Venue distribution
  const venueCounts: Record<string, number> = {};
  for (const paper of papers) {
    const venue = paper.venue || "未知";
    venueCounts[venue] = (venueCounts[venue] || 0) + 1;
  }
  const sortedVenues = Object.entries(venueCounts).sort((a, b) => b[1] - a[1]);
  const maxVenueCount = sortedVenues[0]?.[1] || 1;

  // Tag distribution
  const tagCounts: Record<string, number> = {};
  for (const paper of papers) {
    try {
      const tags: string[] = JSON.parse(paper.tags);
      for (const tag of tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    } catch { /* skip */ }
  }
  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  // Member presentation frequency
  const memberCounts: Record<string, { name: string; id: string; count: number }> = {};
  for (const p of presentations) {
    if (!memberCounts[p.presenterId]) {
      memberCounts[p.presenterId] = {
        name: p.presenter.name,
        id: p.presenter.id,
        count: 0,
      };
    }
    memberCounts[p.presenterId].count++;
  }
  const memberPres = Object.values(memberCounts).sort(
    (a, b) => b.count - a.count,
  );
  const maxPresCount = memberPres[0]?.count || 1;

  // Pool status
  const allPapers = await prisma.paper.findMany({ select: { poolStatus: true } });
  const poolPending = allPapers.filter((p) => p.poolStatus === "PENDING").length;
  const poolRecommended = allPapers.filter((p) => p.poolStatus === "RECOMMENDED").length;
  const poolClaimed = allPapers.filter((p) => p.poolStatus === "CLAIMED").length;
  const poolPresented = allPapers.filter((p) => p.poolStatus === "PRESENTED").length;

  // Weekly trend
  const weeklyData: Record<number, number> = {};
  for (const session of sessions) {
    const wn = session.weekNumber;
    weeklyData[wn] = (weeklyData[wn] || 0) + session.presentations.length;
  }
  const weekNumbers = Object.keys(weeklyData)
    .map(Number)
    .sort((a, b) => a - b);
  const maxWeekly = Math.max(...Object.values(weeklyData), 1);
  const currentWeek = getWeekNumber(new Date());

  return (
    <div className="space-y-6">
      {/* Header with time range */}
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-2xl font-bold">统计面板</h1>
        <div className="flex gap-1 rounded-md bg-muted p-0.5">
          {RANGE_FILTERS.map((f) => (
            <Link
              key={f.value}
              href={`/stats?range=${f.value}`}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                range === f.value
                  ? "bg-charcoal text-white"
                  : "text-mid-gray hover:text-charcoal"
              }`}
            >
              {f.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Overview numbers */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: "论文总数", value: totalPapers },
          { label: "组会次数", value: totalSessions },
          { label: "活跃成员", value: activeMemberCount },
          { label: "汇报篇次", value: totalPresentations },
          { label: "篇/人均", value: avgPerMember },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl bg-card p-4 text-center shadow-card"
          >
            <p className="text-2xl font-bold">{stat.value}</p>
            <p className="text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Weekly trend */}
        <Card>
          <CardHeader>
            <CardTitle>汇报趋势</CardTitle>
          </CardHeader>
          <CardContent>
            {weekNumbers.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="flex items-end gap-1" style={{ height: 120 }}>
                {weekNumbers.map((wn) => {
                  const count = weeklyData[wn] || 0;
                  const heightPct = (count / maxWeekly) * 100;
                  const isCurrent = wn === currentWeek;
                  return (
                    <div
                      key={wn}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <div
                        className={`w-full rounded-t ${
                          isCurrent ? "bg-blue-600" : "bg-primary"
                        }`}
                        style={{ height: `${Math.max(heightPct, 4)}%` }}
                      />
                      <span
                        className={`text-[10px] ${
                          isCurrent
                            ? "font-bold text-blue-600"
                            : "text-muted-foreground"
                        }`}
                      >
                        W{wn}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Member frequency — clickable */}
        <Card>
          <CardHeader>
            <CardTitle>成员汇报频次</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {memberPres.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              memberPres.map((m) => (
                <div key={m.id} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <Link
                      href={`/members/${m.id}`}
                      className="text-blue-600 hover:underline"
                    >
                      {m.name}
                    </Link>
                    <span className="text-muted-foreground">{m.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(m.count / maxPresCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Venue distribution — clickable */}
        <Card>
          <CardHeader>
            <CardTitle>论文来源分布</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {sortedVenues.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              sortedVenues.map(([venue, count]) => (
                <div key={venue} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    {venue !== "未知" ? (
                      <Link
                        href={`/papers?venue=${encodeURIComponent(venue)}`}
                        className="text-blue-600 hover:underline"
                      >
                        {venue}
                      </Link>
                    ) : (
                      <span>{venue}</span>
                    )}
                    <span className="text-muted-foreground">{count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(count / maxVenueCount) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Pool status — clickable colored cards */}
        <Card>
          <CardHeader>
            <CardTitle>论文池状态</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/papers?status=PENDING"
                className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-center hover:bg-amber-100 transition-colors"
              >
                <p className="text-2xl font-bold text-amber-800">{poolPending}</p>
                <p className="text-xs text-amber-600">待汇报 →</p>
              </Link>
              <Link
                href="/papers?status=RECOMMENDED"
                className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-center hover:bg-blue-100 transition-colors"
              >
                <p className="text-2xl font-bold text-blue-800">{poolRecommended}</p>
                <p className="text-xs text-blue-600">推荐 →</p>
              </Link>
              <Link
                href="/papers?status=CLAIMED"
                className="rounded-lg bg-green-50 border border-green-200 p-3 text-center hover:bg-green-100 transition-colors"
              >
                <p className="text-2xl font-bold text-green-800">{poolClaimed}</p>
                <p className="text-xs text-green-600">已认领 →</p>
              </Link>
              <Link
                href="/papers?status=PRESENTED"
                className="rounded-lg bg-muted border border-border p-3 text-center hover:bg-muted/80 transition-colors"
              >
                <p className="text-2xl font-bold">{poolPresented}</p>
                <p className="text-xs text-muted-foreground">已汇报 →</p>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* Tag distribution — full width, clickable pills */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>标签分布</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedTags.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sortedTags.map(([tag, count]) => (
                  <Link key={tag} href={`/papers?tag=${encodeURIComponent(tag)}`}>
                    <Badge
                      variant="secondary"
                      className="cursor-pointer hover:bg-secondary/80 text-sm px-3 py-1"
                    >
                      {tag} <strong className="ml-1">{count}</strong>
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
```

Note: The papers list page (`papers/page.tsx`) needs to also support a `venue` query parameter for the click-through from stats to work. Add this filter to the existing papers page. In the `where` clause, add:

```typescript
if (params.venue) {
  where.venue = params.venue;
}
```

And update the `searchParams` type to include `venue?: string`.

- [ ] **Step 2: Update papers page to support venue filter**

In `src/app/(dashboard)/papers/page.tsx`, add `venue` support:

1. Update the searchParams type: add `venue?: string`
2. After `const tag = params.tag ?? ""`, add `const venue = params.venue ?? ""`
3. In the where building section, add:
```typescript
if (venue) {
  where.venue = venue;
}
```

- [ ] **Step 3: Verify in browser**

Navigate to `/stats`. Check: time range tabs, overview numbers, weekly trend chart, clickable member names, clickable venue names (links to `/papers?venue=...`), clickable tags, colored pool status cards (links to `/papers?status=...`).

- [ ] **Step 4: Commit**

```bash
git add src/app/(dashboard)/stats/page.tsx src/app/(dashboard)/papers/page.tsx
git commit -m "feat: enhance stats panel with time range, trend chart, and click-through"
```

---

## Self-Review Checklist

**Spec coverage:** All 5 modules from the design spec are covered:
- Module 1 (auto-gen + session list): Tasks 7, 8
- Module 2 (papers): Tasks 3, 4, 5
- Module 3 (PPT): Task 6
- Module 4 (schedule): Task 9
- Module 5 (stats): Task 10
- Foundation (migration, file API): Tasks 1, 2

**Placeholder scan:** No TBD/TODO. Task 9 step 2 (rotation-list.tsx rewrite) describes the changes needed but doesn't include full code — this is because the file is complex with dnd-kit and the implementer should extend the existing pattern rather than wholesale replace. The description is sufficiently detailed for implementation.

**Type consistency:** `RotationItem` interface extended consistently. Server action signatures match their callers. `Paper.note` field used consistently across addPaper, updatePaper, and the detail page.
