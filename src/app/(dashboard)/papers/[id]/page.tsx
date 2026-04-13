import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Star, Calendar, User } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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

  async function markRecommended() {
    "use server";
    await prisma.paper.update({
      where: { id },
      data: { poolStatus: "RECOMMENDED" },
    });
    const { revalidatePath } = await import("next/cache");
    revalidatePath(`/papers/${id}`);
  }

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

        {paper.abstract && (
          <div className="mb-4">
            <h2 className="font-cal mb-1 text-sm text-charcoal">摘要</h2>
            <p className="text-sm leading-relaxed text-mid-gray">
              {paper.abstract}
            </p>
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

      {isAdmin && paper.poolStatus === "PENDING" && (
        <div className="rounded-xl bg-card p-4 shadow-card">
          <h2 className="font-cal mb-3 text-sm text-charcoal">管理员操作</h2>
          <form action={markRecommended}>
            <Button variant="outline" size="sm">
              <Star className="size-4" data-icon="inline-start" />
              标记为推荐
            </Button>
          </form>
        </div>
      )}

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
                    {pres.session.date.toLocaleDateString("zh-CN")} ·
                    第 {pres.session.weekNumber} 周
                  </p>
                </div>
                {pres.note && (
                  <p className="text-xs text-mid-gray max-w-xs truncate">
                    {pres.note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
