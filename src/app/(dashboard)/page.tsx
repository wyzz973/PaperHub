import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import {
  FileText,
  CalendarCheck,
  Users,
  CalendarClock,
  User,
  BookOpen,
} from "lucide-react";
import { generateFortune } from "@/lib/fortune";
import { FortuneCard } from "@/components/fortune-card";

export default async function DashboardPage() {
  const user = await requireAuth();

  const [paperCount, completedSessionCount, activeMemberCount, upcomingSession] =
    await Promise.all([
      prisma.paper.count(),
      prisma.session.count({ where: { status: "COMPLETED" } }),
      prisma.user.count({ where: { status: "ACTIVE" } }),
      prisma.session.findFirst({
        where: { status: "SCHEDULED" },
        orderBy: { date: "asc" },
        include: {
          presentations: {
            orderBy: { order: "asc" },
            include: {
              presenter: true,
              paper: true,
            },
          },
        },
      }),
    ]);

  const stats = [
    {
      label: "论文总数",
      value: paperCount,
      icon: FileText,
      color: "text-blue-600",
      bg: "bg-blue-50",
    },
    {
      label: "已完成组会",
      value: completedSessionCount,
      icon: CalendarCheck,
      color: "text-green-600",
      bg: "bg-green-50",
    },
    {
      label: "活跃成员",
      value: activeMemberCount,
      icon: Users,
      color: "text-violet-600",
      bg: "bg-violet-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-cal text-2xl text-charcoal">
          欢迎回来，{user.name}
        </h1>
        <p className="mt-1 text-sm text-mid-gray">
          这里是你的论文汇报管理仪表盘
        </p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl bg-white p-5 shadow-card"
          >
            <div className="flex items-center gap-3">
              <div className={`rounded-lg p-2.5 ${stat.bg}`}>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </div>
              <div>
                <p className="text-sm text-mid-gray">{stat.label}</p>
                <p className="font-cal text-2xl text-charcoal">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 今日运势 */}
      <FortuneCard fortune={await generateFortune(user.id)} />

      {/* 下次组会 */}
      <div className="rounded-xl bg-white p-6 shadow-card">
        <div className="flex items-center gap-2 mb-5">
          <CalendarClock className="h-5 w-5 text-mid-gray" />
          <h2 className="font-cal text-lg text-charcoal">下次组会</h2>
        </div>

        {upcomingSession ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-flex items-center rounded-md bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                第 {upcomingSession.weekNumber} 周
              </span>
              <span className="text-charcoal font-medium">
                {new Date(upcomingSession.date).toLocaleDateString("zh-CN", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                  weekday: "long",
                })}
              </span>
            </div>

            <div className="divide-y divide-border-gray rounded-lg border border-border-gray">
              {upcomingSession.presentations.map((p, i) => (
                <div key={p.id} className="flex items-start gap-3 p-4">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-light-gray text-xs font-medium text-mid-gray">
                    {i + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-sm">
                      <User className="h-3.5 w-3.5 text-mid-gray" />
                      <span className="font-medium text-charcoal">
                        {p.presenter.name}
                      </span>
                    </div>
                    {p.paper ? (
                      <div className="mt-1 flex items-start gap-2 text-sm">
                        <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mid-gray" />
                        <span className="text-mid-gray line-clamp-1">
                          {p.paper.title}
                        </span>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-mid-gray/60">
                        尚未选择论文
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-mid-gray">暂无已安排的组会</p>
        )}
      </div>
    </div>
  );
}
