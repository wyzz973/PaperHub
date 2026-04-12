import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default async function SharePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  const shareToken = await prisma.shareToken.findFirst({
    where: { token, isActive: true },
  });

  if (!shareToken) notFound();

  const sessions = await prisma.session.findMany({
    include: {
      presentations: {
        include: {
          paper: true,
          presenter: true,
        },
        orderBy: { order: "asc" },
      },
    },
    orderBy: { date: "desc" },
    take: 20,
  });

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8">
        <h1 className="font-cal text-3xl font-bold">论文汇报记录</h1>
        <p className="mt-1 text-sm text-muted-foreground">只读访客视图</p>
      </div>

      {sessions.length === 0 ? (
        <p className="text-muted-foreground">暂无组会记录</p>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <Card key={session.id}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">
                    第 {session.weekNumber} 周组会
                  </CardTitle>
                  <span className="text-sm text-muted-foreground">
                    {session.date.toLocaleDateString("zh-CN")}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                {session.presentations.length === 0 ? (
                  <p className="text-sm text-muted-foreground">无汇报</p>
                ) : (
                  <div className="space-y-2">
                    {session.presentations.map((pres) => (
                      <div key={pres.id} className="flex items-center justify-between text-sm">
                        <div>
                          <span className="font-medium">
                            {pres.paper?.title ?? "未关联论文"}
                          </span>
                          {pres.paper?.venue && (
                            <Badge variant="outline" className="ml-2">
                              {pres.paper.venue}
                            </Badge>
                          )}
                        </div>
                        <span className="text-muted-foreground">{pres.presenter.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
