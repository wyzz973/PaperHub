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
import { Button } from "@/components/ui/button";
import { TagSelect } from "@/components/tag-select";
import { updatePaper, deletePaper, updatePaperStatus } from "@/actions/papers";
import { Star, Pencil, Trash2 } from "lucide-react";

interface PaperData {
  id: string;
  title: string;
  authors: string;
  doi: string | null;
  venue: string | null;
  year: number | null;
  note: string | null;
  tags: string[];
  poolStatus: string;
}

function PaperEditDialog({
  open,
  onOpenChange,
  paper,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  paper: PaperData;
}) {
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

export function PaperAdminActions({
  paper,
  showRecommend,
}: {
  paper: PaperData;
  showRecommend: boolean;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deletePaper(paper.id);
      router.push("/papers");
    } finally {
      setDeleting(false);
    }
  }

  async function handleRecommend() {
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
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" />
            删除论文
          </Button>
        </div>
      </div>

      <PaperEditDialog open={editOpen} onOpenChange={setEditOpen} paper={paper} />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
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
