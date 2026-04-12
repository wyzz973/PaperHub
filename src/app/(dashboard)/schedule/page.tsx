import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { getRotationList } from "@/lib/rotation";
import { RotationList } from "@/components/rotation-list";
import { SessionCard } from "@/components/session-card";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import { CalendarDays, ListOrdered } from "lucide-react";

export default async function SchedulePage() {
  await requireAuth();

  const rotationMembers = await getRotationList();
  const rotationItems = rotationMembers.map((m) => ({
    id: m.id,
    userId: m.userId,
    userName: m.user.name,
    order: m.order,
    userStatus: m.user.status,
  }));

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
              <RotationList items={rotationItems} />
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">
                暂无排班成员
              </p>
            )}
          </CardContent>
        </Card>

        {/* Right: Upcoming sessions */}
        <div className="space-y-4">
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
