import Link from "next/link";
import { ArrowLeft, Plus, Search } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Input } from "@/components/ui/input";
import { PaperCard } from "@/components/paper-card";
import { SearchEasterEgg } from "@/components/search-easter-egg";

const STATUS_FILTERS = [
  { value: "", label: "全部" },
  { value: "PENDING", label: "待汇报" },
  { value: "RECOMMENDED", label: "推荐" },
  { value: "CLAIMED", label: "已认领" },
  { value: "PRESENTED", label: "已汇报" },
];

export default async function PapersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tag?: string; venue?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const q = params.q ?? "";
  const status = params.status ?? "";
  const tag = params.tag ?? "";
  const venue = params.venue ?? "";

  const where: Record<string, unknown> = {};

  if (q) {
    where.OR = [
      { title: { contains: q } },
      { authors: { contains: q } },
    ];
  }

  if (status) {
    where.poolStatus = status;
  }

  if (tag) {
    where.tags = { contains: tag };
  }

  if (venue) {
    where.venue = venue;
  }

  const papers = await prisma.paper.findMany({
    where,
    include: { addedBy: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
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
        <Link
          href="/papers/new"
          className="inline-flex items-center gap-2 rounded-md bg-charcoal px-4 py-2 text-sm font-medium text-white hover:opacity-70 transition-opacity"
        >
          <Plus className="size-4" />
          添加论文
        </Link>
      </div>

      <SearchEasterEgg query={q}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form className="relative flex-1" action="/papers" method="get">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-mid-gray" />
          <Input
            name="q"
            placeholder="搜索论文标题或作者..."
            defaultValue={q}
            className="h-9 pl-8"
          />
          {status && <input type="hidden" name="status" value={status} />}
          {tag && <input type="hidden" name="tag" value={tag} />}
        </form>

        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const isActive = status === f.value;
            return (
              <Link
                key={f.value}
                href={`/papers?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(f.value ? { status: f.value } : {}),
                  ...(tag ? { tag } : {}),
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
      </div>
      </SearchEasterEgg>

      {papers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border-gray py-16">
          <p className="text-mid-gray">暂无论文</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {papers.map((paper: typeof papers[number]) => {
            let tags: string[] = [];
            try {
              tags = JSON.parse(paper.tags);
            } catch {
              /* ignore */
            }
            return (
              <PaperCard
                key={paper.id}
                id={paper.id}
                title={paper.title}
                authors={paper.authors}
                venue={paper.venue}
                year={paper.year}
                tags={tags}
                poolStatus={paper.poolStatus}
                addedByName={paper.addedBy.name}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
