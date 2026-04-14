import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  User,
  ExternalLink,
  Download,
} from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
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
              <a
                href={`/api/files/${paper.pdfPath}?action=view`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <ExternalLink className="size-3.5" />
                在线查看 PDF
              </a>
              <a
                href={`/api/files/${paper.pdfPath}?action=download`}
                className={buttonVariants({ variant: "outline", size: "sm" })}
              >
                <Download className="size-3.5" />
                下载 PDF
              </a>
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
            {paper.presentations.map(
              (pres: (typeof paper.presentations)[number]) => (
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
                      <>
                        <a
                          href={`/api/files/${pres.pptPath}?action=view`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          <ExternalLink className="size-3.5" />
                          预览
                        </a>
                        <a
                          href={`/api/files/${pres.pptPath}?action=download`}
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          <Download className="size-3.5" />
                          下载
                        </a>
                      </>
                    )}
                    <Link
                      href={`/sessions/${pres.sessionId}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      查看组会 →
                    </Link>
                  </div>
                </div>
              ),
            )}
          </div>
        )}
      </div>
    </div>
  );
}
