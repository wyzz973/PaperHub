import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { getNextPresenter } from "@/lib/rotation";
import { RotationList } from "@/components/rotation-list";
import { SessionCard } from "@/components/session-card";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { CalendarDays, ListOrdered, BarChart3 } from "lucide-react";

export default async function SchedulePage() {
  const user = await requireAuth();
  const isAdmin = user.role === "ADMIN";

  // Get ALL rotation members (including inactive)
  const allRotationMembers = await prisma.rotationOrder.findMany({
    orderBy: { order: "asc" },
    include: {
      user: { select: { id: true, name: true, status: true } },
    },
  });

  const nextPresenter = await getNextPresenter();

  // Get last presentation date for each user
  const lastPresentationsByUser = await prisma.presentation.groupBy({
    by: ["presenterId"],
    _max: { createdAt: true },
  });
  const lastPresMap = new Map(
    lastPresentationsByUser.map((p) => [
      p.presenterId,
      p._max.createdAt?.toLocaleDateString("zh-CN") ?? null,
    ]),
  );

  // Build rotation items with extra data
  const rotationItems = allRotationMembers.map((m) => ({
    id: m.id,
    userId: m.userId,
    userName: m.user.name,
    order: m.order,
    userStatus: m.user.status,
    isActive: m.isActive,
    lastPresentation: lastPresMap.get(m.userId) ?? null,
  }));

  // Users NOT in rotation
  const rotationUserIds = new Set(allRotationMembers.map((m) => m.userId));
  const availableMembers = await prisma.user.findMany({
    where: {
      status: "ACTIVE",
      id: { notIn: Array.from(rotationUserIds) },
    },
    select: { id: true, name: true },
  });

  // Stats
  const activeCount = allRotationMembers.filter(
    (m) => m.isActive && m.user.status === "ACTIVE",
  ).length;
  const pausedCount = allRotationMembers.filter((m) => !m.isActive).length;

  const upcomingSessions = await prisma.session.findMany({
    where: { status: "SCHEDULED" },
    orderBy: { date: "asc" },
    take: 5,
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

  const nextSession = upcomingSessions[0] ?? null;

  return (
    <div className="space-y-6">
      <h1 className="font-cal text-2xl font-bold">排班管理</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left: Rotation order */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListOrdered className="size-4" />
              轮次顺序
            </CardTitle>
          </CardHeader>
          <CardContent>
            {rotationItems.length > 0 ? (
              <RotationList
                items={rotationItems}
                nextPresenterId={nextPresenter?.userId ?? null}
                isAdmin={isAdmin}
                availableMembers={availableMembers}
              />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                暂无排班成员
              </p>
            )}
          </CardContent>
        </Card>

        {/* Right: Overview + Upcoming */}
        <div className="space-y-4">
          {/* Overview cards */}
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
                      ? nextSession.date.toLocaleDateString("zh-CN", {
                          month: "short",
                          day: "numeric",
                        })
                      : "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">下次组会</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Upcoming sessions */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarDays className="size-4" />
                近期组会
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingSessions.length > 0 ? (
                upcomingSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    id={session.id}
                    date={session.date}
                    weekNumber={session.weekNumber}
                    status={session.status}
                    presentations={session.presentations.map((p) => ({
                      order: p.order,
                      presenterName: p.presenter.name,
                      paperTitle: p.paper?.title ?? null,
                      hasPpt: !!p.pptPath,
                    }))}
                  />
                ))
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  暂无已排期组会
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
