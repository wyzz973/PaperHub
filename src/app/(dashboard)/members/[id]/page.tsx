import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MemberEditButton } from "@/components/member-edit-dialog";
import { UserAvatar } from "@/components/user-avatar";
import { getUserAchievements } from "@/lib/achievements";
import { AchievementBadges } from "@/components/achievement-badges";

export default async function MemberProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const currentUser = await requireAuth();
  const { id } = await params;

  const member = await prisma.user.findUnique({
    where: { id },
    include: {
      presentations: {
        include: {
          paper: true,
          session: true,
        },
        orderBy: { createdAt: "desc" },
      },
      papers: true,
    },
  });

  if (!member) notFound();

  const achievements = await getUserAchievements(member.id);

  // 统计研究方向分布
  const tagCounts: Record<string, number> = {};
  for (const pres of member.presentations) {
    if (pres.paper?.tags) {
      try {
        const tags: string[] = JSON.parse(pres.paper.tags);
        for (const tag of tags) {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        }
      } catch {
        // skip invalid JSON
      }
    }
  }

  const sortedTags = Object.entries(tagCounts).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-6">
      {/* 成员信息头部 */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <UserAvatar name={member.name} avatarUrl={member.avatarUrl} size="lg" />
            <div>
              <h1 className="font-cal text-3xl font-bold">
                {member.name}
                {member.nickname && (
                  <span className="ml-2 text-xl font-normal text-muted-foreground">({member.nickname})</span>
                )}
              </h1>
              <p className="mt-0.5 text-muted-foreground">{member.email}</p>
            </div>
          </div>
          {(currentUser.role === "ADMIN" || currentUser.id === member.id) && (
            <MemberEditButton
              member={{
                id: member.id,
                name: member.name,
                nickname: member.nickname,
                email: member.email,
                role: member.role,
              }}
              isAdmin={currentUser.role === "ADMIN"}
            />
          )}
        </div>
        <div className="mt-2 flex items-center gap-2">
          <Badge variant={member.role === "ADMIN" ? "default" : "secondary"}>
            {member.role === "ADMIN" ? "管理员" : "成员"}
          </Badge>
          <Badge variant={member.status === "ACTIVE" ? "default" : "outline"}>
            {member.status === "ACTIVE" ? "在读" : "已毕业"}
          </Badge>
          <span className="text-sm text-muted-foreground">
            加入时间：{member.joinedAt.toLocaleDateString("zh-CN")}
          </span>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">汇报次数</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{member.presentations.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">添加论文</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{member.papers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">涉及方向</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{sortedTags.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* 成就墙 */}
      <Card>
        <CardHeader>
          <CardTitle>成就墙</CardTitle>
        </CardHeader>
        <CardContent>
          <AchievementBadges
            achievements={achievements.map((a) => ({
              ...a,
              unlockedAt: a.unlockedAt?.toISOString() ?? null,
            }))}
          />
        </CardContent>
      </Card>

      {/* 研究方向分布 */}
      {sortedTags.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>研究方向分布</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {sortedTags.map(([tag, count]) => (
                <Badge key={tag} variant="secondary">
                  {tag} ({count})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 汇报历史 */}
      <Card>
        <CardHeader>
          <CardTitle>汇报历史</CardTitle>
        </CardHeader>
        <CardContent>
          {member.presentations.length === 0 ? (
            <p className="text-sm text-muted-foreground">暂无汇报记录</p>
          ) : (
            <div className="space-y-3">
              {member.presentations.map((pres) => (
                <div key={pres.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div>
                    <p className="font-medium">
                      {pres.paper ? (
                        <Link href={`/papers/${pres.paper.id}`} className="text-blue-600 hover:underline">
                          {pres.paper.title}
                        </Link>
                      ) : (
                        "未关联论文"
                      )}
                    </p>
                    {pres.paper?.venue && (
                      <p className="text-sm text-muted-foreground">{pres.paper.venue}</p>
                    )}
                  </div>
                  <Link
                    href={`/sessions/${pres.sessionId}`}
                    className="text-sm text-blue-600 hover:underline whitespace-nowrap"
                  >
                    {pres.session.date.toLocaleDateString("zh-CN")}
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
