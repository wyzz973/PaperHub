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
  searchParams: Promise<{ range?: string }>;
}) {
  await requireAuth();
  const params = await searchParams;
  const range = params.range ?? "semester";

  // Get semester dates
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
  }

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
        where: dateFilter ? { session: { date: dateFilter } } : {},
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
    } catch {
      /* skip */
    }
  }
  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  // Member presentation frequency
  const memberCounts: Record<
    string,
    { name: string; id: string; count: number }
  > = {};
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

  // Pool status (always full scope)
  const allPapers = await prisma.paper.findMany({
    select: { poolStatus: true },
  });
  const poolPending = allPapers.filter(
    (p) => p.poolStatus === "PENDING",
  ).length;
  const poolRecommended = allPapers.filter(
    (p) => p.poolStatus === "RECOMMENDED",
  ).length;
  const poolClaimed = allPapers.filter(
    (p) => p.poolStatus === "CLAIMED",
  ).length;
  const poolPresented = allPapers.filter(
    (p) => p.poolStatus === "PRESENTED",
  ).length;

  // Weekly trend
  const weeklyData: Record<number, number> = {};
  for (const session of sessions) {
    const wn = session.weekNumber;
    weeklyData[wn] =
      (weeklyData[wn] || 0) + session.presentations.length;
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
              <div
                className="flex items-end gap-1"
                style={{ height: 120 }}
              >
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
                          isCurrent ? "bg-blue-500" : "bg-blue-200"
                        }`}
                        style={{
                          height: `${Math.max(heightPct, 4)}%`,
                        }}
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
              memberPres.map((m, i) => {
                const colors = [
                  "bg-gradient-to-r from-blue-400 to-blue-500",
                  "bg-gradient-to-r from-violet-400 to-violet-500",
                  "bg-gradient-to-r from-amber-400 to-amber-500",
                  "bg-gradient-to-r from-emerald-400 to-emerald-500",
                  "bg-gradient-to-r from-rose-400 to-rose-500",
                  "bg-gradient-to-r from-cyan-400 to-cyan-500",
                ];
                return (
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
                      className={`h-2 rounded-full ${colors[i % colors.length]} transition-all`}
                      style={{
                        width: `${(m.count / maxPresCount) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                );
              })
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
              sortedVenues.map(([venue, count], i) => {
                const colors = [
                  "bg-gradient-to-r from-emerald-400 to-teal-500",
                  "bg-gradient-to-r from-orange-400 to-orange-500",
                  "bg-gradient-to-r from-sky-400 to-sky-500",
                  "bg-gradient-to-r from-pink-400 to-pink-500",
                  "bg-gradient-to-r from-indigo-400 to-indigo-500",
                  "bg-gradient-to-r from-lime-400 to-lime-500",
                ];
                return (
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
                      className={`h-2 rounded-full ${colors[i % colors.length]} transition-all`}
                      style={{
                        width: `${(count / maxVenueCount) * 100}%`,
                      }}
                    />
                  </div>
                </div>
                );
              })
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
                <p className="text-2xl font-bold text-amber-800">
                  {poolPending}
                </p>
                <p className="text-xs text-amber-600">待汇报 →</p>
              </Link>
              <Link
                href="/papers?status=RECOMMENDED"
                className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-center hover:bg-blue-100 transition-colors"
              >
                <p className="text-2xl font-bold text-blue-800">
                  {poolRecommended}
                </p>
                <p className="text-xs text-blue-600">推荐 →</p>
              </Link>
              <Link
                href="/papers?status=CLAIMED"
                className="rounded-lg bg-green-50 border border-green-200 p-3 text-center hover:bg-green-100 transition-colors"
              >
                <p className="text-2xl font-bold text-green-800">
                  {poolClaimed}
                </p>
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
                  <Link
                    key={tag}
                    href={`/papers?tag=${encodeURIComponent(tag)}`}
                  >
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
