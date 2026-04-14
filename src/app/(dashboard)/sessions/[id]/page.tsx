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

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" }
> = {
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

  const isAdmin = user.role === "ADMIN";
  const isCompleted = session.status === "COMPLETED";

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
            {session.date.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })}组会
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <CalendarDays className="size-3.5" />
            第{session.weekNumber}周 ·{" "}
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
          const canUpload = isAdmin || p.presenter.id === user.id;
          const hasPaper = !!p.paper;

          return (
            <Card key={p.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Presentation className="size-4" />
                    汇报 {p.order}
                  </CardTitle>
                  {isAdmin && !isCompleted && (
                    <form
                      action={changePresenter}
                      className="flex items-center gap-1"
                    >
                      <input
                        type="hidden"
                        name="presentationId"
                        value={p.id}
                      />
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
                      <Button
                        type="submit"
                        variant="ghost"
                        size="sm"
                        className="text-xs h-7 px-2"
                      >
                        更换
                      </Button>
                    </form>
                  )}
                </div>
                <CardDescription>汇报人：{p.presenter.name}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {p.paper ? (
                  <Link
                    href={`/papers/${p.paper.id}`}
                    className="block rounded-md bg-muted/50 p-3 hover:bg-muted transition-colors"
                  >
                    <p className="text-sm font-medium">{p.paper.title}</p>
                  </Link>
                ) : session.status === "SCHEDULED" ? (
                  <form action={assignPaper} className="space-y-2">
                    <input
                      type="hidden"
                      name="presentationId"
                      value={p.id}
                    />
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
