import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createSession } from "@/actions/sessions";
import { SessionCard } from "@/components/session-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";

export default async function SessionsPage() {
  const user = await requireAuth();

  const sessions = await prisma.session.findMany({
    orderBy: { date: "desc" },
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
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-2xl font-bold">组会列表</h1>
      </div>

      {user.role === "ADMIN" && (
        <form action={async (formData: FormData) => {
          "use server";
          const date = formData.get("date") as string;
          if (date) await createSession(date);
        }} className="flex items-end gap-3">
          <div className="space-y-1.5">
            <label htmlFor="date" className="text-sm font-medium">
              组会日期
            </label>
            <Input id="date" name="date" type="date" required />
          </div>
          <Button type="submit">
            <Plus className="size-4" />
            创建组会
          </Button>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sessions.map((session) => (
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
        ))}
      </div>

      {sessions.length === 0 && (
        <div className="py-12 text-center text-muted-foreground">
          暂无组会记录
        </div>
      )}
    </div>
  );
}
