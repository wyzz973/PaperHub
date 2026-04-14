import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { addMember, updateMemberStatus } from "@/actions/members";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MemberEditButton } from "@/components/member-edit-dialog";
import { UserAvatar } from "@/components/user-avatar";

export default async function AdminMembersPage() {
  await requireAdmin();

  const members = await prisma.user.findMany({
    include: {
      presentations: true,
      papers: true,
    },
    orderBy: { joinedAt: "asc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="font-cal text-3xl font-bold">成员管理</h1>

      <Card>
        <CardHeader>
          <CardTitle>添加成员</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={async (formData: FormData) => {
              "use server";
              await addMember(formData);
            }}
            className="flex items-end gap-4"
          >
            <div className="space-y-2">
              <Label htmlFor="name">姓名</Label>
              <Input id="name" name="name" required placeholder="姓名" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">邮箱</Label>
              <Input
                id="email"
                name="email"
                type="email"
                required
                placeholder="邮箱"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">密码</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
                placeholder="密码"
                autoComplete="new-password"
              />
            </div>
            <Button type="submit">添加</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>成员列表</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left">
                  <th className="pb-2 font-medium">姓名</th>
                  <th className="pb-2 font-medium">邮箱</th>
                  <th className="pb-2 font-medium">角色</th>
                  <th className="pb-2 font-medium">状态</th>
                  <th className="pb-2 font-medium">汇报次数</th>
                  <th className="pb-2 font-medium">添加论文</th>
                  <th className="pb-2 font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id} className="border-b">
                    <td className="py-3">
                      <Link
                        href={`/members/${member.id}`}
                        className="flex items-center gap-2 text-blue-600 hover:underline"
                      >
                        <UserAvatar name={member.name} avatarUrl={member.avatarUrl} size="sm" />
                        <span>
                          {member.name}
                          {member.nickname && (
                            <span className="ml-1 text-muted-foreground text-xs">({member.nickname})</span>
                          )}
                        </span>
                      </Link>
                    </td>
                    <td className="py-3 text-muted-foreground">
                      {member.email}
                    </td>
                    <td className="py-3">
                      <Badge
                        variant={
                          member.role === "ADMIN" ? "default" : "secondary"
                        }
                      >
                        {member.role === "ADMIN" ? "管理员" : "成员"}
                      </Badge>
                    </td>
                    <td className="py-3">
                      <Badge
                        variant={
                          member.status === "ACTIVE" ? "default" : "outline"
                        }
                      >
                        {member.status === "ACTIVE" ? "在读" : "已毕业"}
                      </Badge>
                    </td>
                    <td className="py-3">{member.presentations.length}</td>
                    <td className="py-3">{member.papers.length}</td>
                    <td className="py-3">
                      <div className="flex gap-2">
                        <MemberEditButton
                          member={{
                            id: member.id,
                            name: member.name,
                            nickname: member.nickname,
                            email: member.email,
                            role: member.role,
                          }}
                          isAdmin={true}
                        />
                        {member.status === "ACTIVE" ? (
                          <form
                            action={async () => {
                              "use server";
                              await updateMemberStatus(
                                member.id,
                                "GRADUATED",
                              );
                            }}
                          >
                            <Button variant="outline" size="sm" type="submit">
                              标记毕业
                            </Button>
                          </form>
                        ) : (
                          <form
                            action={async () => {
                              "use server";
                              await updateMemberStatus(member.id, "ACTIVE");
                            }}
                          >
                            <Button variant="outline" size="sm" type="submit">
                              恢复在读
                            </Button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
