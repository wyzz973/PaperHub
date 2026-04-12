import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function StatsPage() {
  await requireAuth();

  const [papers, users, presentations] = await Promise.all([
    prisma.paper.findMany({ include: { presentations: true } }),
    prisma.user.findMany({ include: { presentations: true } }),
    prisma.presentation.findMany({ include: { presenter: true } }),
  ]);

  // 论文来源分布
  const venueCounts: Record<string, number> = {};
  for (const paper of papers) {
    const venue = paper.venue || "未知";
    venueCounts[venue] = (venueCounts[venue] || 0) + 1;
  }
  const sortedVenues = Object.entries(venueCounts).sort((a, b) => b[1] - a[1]);
  const maxVenueCount = sortedVenues[0]?.[1] || 1;

  // 标签分布
  const tagCounts: Record<string, number> = {};
  for (const paper of papers) {
    try {
      const tags: string[] = JSON.parse(paper.tags);
      for (const tag of tags) {
        tagCounts[tag] = (tagCounts[tag] || 0) + 1;
      }
    } catch {
      // skip
    }
  }
  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  // 成员汇报频次
  const memberPres = users
    .map((u) => ({ name: u.name, count: u.presentations.length }))
    .sort((a, b) => b.count - a.count);
  const maxPresCount = memberPres[0]?.count || 1;

  // 论文池状态
  const poolPending = papers.filter((p) => p.poolStatus === "PENDING").length;
  const poolRecommended = papers.filter((p) => p.poolStatus === "RECOMMENDED").length;
  const poolClaimed = papers.filter((p) => p.poolStatus === "CLAIMED").length;
  const poolPresented = papers.filter((p) => p.poolStatus === "PRESENTED").length;

  return (
    <div className="space-y-6">
      <h1 className="font-cal text-3xl font-bold">统计面板</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 论文来源分布 */}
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
                    <span>{venue}</span>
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

        {/* 标签分布 */}
        <Card>
          <CardHeader>
            <CardTitle>标签分布</CardTitle>
          </CardHeader>
          <CardContent>
            {sortedTags.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {sortedTags.map(([tag, count]) => (
                  <Badge key={tag} variant="secondary">
                    {tag} ({count})
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* 成员汇报频次 */}
        <Card>
          <CardHeader>
            <CardTitle>成员汇报频次</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {memberPres.length === 0 ? (
              <p className="text-sm text-muted-foreground">暂无数据</p>
            ) : (
              memberPres.map((m) => (
                <div key={m.name} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{m.name}</span>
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

        {/* 论文池状态 */}
        <Card>
          <CardHeader>
            <CardTitle>论文池状态</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-3xl font-bold">{poolPending}</p>
                <p className="text-sm text-muted-foreground">待汇报</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">{poolRecommended}</p>
                <p className="text-sm text-muted-foreground">推荐</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">{poolClaimed}</p>
                <p className="text-sm text-muted-foreground">已认领</p>
              </div>
              <div className="text-center">
                <p className="text-3xl font-bold">{poolPresented}</p>
                <p className="text-sm text-muted-foreground">已汇报</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
