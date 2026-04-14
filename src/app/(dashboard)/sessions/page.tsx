import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { createSession } from "@/actions/sessions";
import { autoGenerateSessions } from "@/lib/auto-generate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatePicker } from "@/components/date-picker";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Plus, Search, CalendarDays, Presentation } from "lucide-react";
import { SessionActionsMenu } from "@/components/session-actions-menu";

const STATUS_FILTERS = [
  { value: "", label: "全部" },
  { value: "SCHEDULED", label: "已排期" },
  { value: "COMPLETED", label: "已完成" },
];

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" }
> = {
  SCHEDULED: { label: "已排期", variant: "outline" },
  COMPLETED: { label: "已完成", variant: "default" },
};

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; member?: string }>;
}) {
  const user = await requireAuth();
  const params = await searchParams;
  const q = params.q ?? "";
  const status = params.status ?? "";
  const member = params.member ?? "";
  const isAdmin = user.role === "ADMIN";

  // Trigger auto-generation on page load
  await autoGenerateSessions();

  const where: Record<string, unknown> = {};
  if (status) {
    where.status = status;
  }

  const sessions = await prisma.session.findMany({
    where,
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

  // Client-side filtering for search and member
  let filtered = sessions;
  if (q) {
    const query = q.toLowerCase();
    filtered = filtered.filter((s) =>
      s.presentations.some(
        (p) =>
          p.presenter.name.toLowerCase().includes(query) ||
          (p.paper?.title ?? "").toLowerCase().includes(query),
      ),
    );
  }
  if (member) {
    filtered = filtered.filter((s) =>
      s.presentations.some((p) => p.presenter.id === member),
    );
  }

  const allMembers = await prisma.user.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-cal text-2xl font-bold">组会列表</h1>
        {isAdmin && (
          <form
            action={async (formData: FormData) => {
              "use server";
              const date = formData.get("date") as string;
              if (date) await createSession(date);
            }}
            className="flex items-center gap-2"
          >
            <DatePicker name="date" required placeholder="选择日期" className="w-[160px]" />
            <Button type="submit" size="sm">
              <Plus className="size-4" />
              创建组会
            </Button>
          </form>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form className="relative flex-1" action="/sessions" method="get">
          <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-mid-gray" />
          <Input
            name="q"
            placeholder="搜索成员、论文..."
            defaultValue={q}
            className="h-9 pl-8"
          />
          {status && <input type="hidden" name="status" value={status} />}
          {member && <input type="hidden" name="member" value={member} />}
        </form>

        <div className="flex gap-1.5">
          {STATUS_FILTERS.map((f) => {
            const isActive = status === f.value;
            return (
              <Link
                key={f.value}
                href={`/sessions?${new URLSearchParams({
                  ...(q ? { q } : {}),
                  ...(f.value ? { status: f.value } : {}),
                  ...(member ? { member } : {}),
                }).toString()}`}
                className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-charcoal text-white"
                    : "border border-border-gray bg-white text-charcoal hover:bg-light-gray"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>

        {/* Member filter as Links */}
        <div className="flex gap-1.5">
          <Link
            href={`/sessions?${new URLSearchParams({
              ...(q ? { q } : {}),
              ...(status ? { status } : {}),
            }).toString()}`}
            className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              !member
                ? "bg-charcoal text-white"
                : "border border-border-gray bg-white text-charcoal hover:bg-light-gray"
            }`}
          >
            所有成员
          </Link>
          {allMembers.map((m) => (
            <Link
              key={m.id}
              href={`/sessions?${new URLSearchParams({
                ...(q ? { q } : {}),
                ...(status ? { status } : {}),
                member: m.id,
              }).toString()}`}
              className={`inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                member === m.id
                  ? "bg-charcoal text-white"
                  : "border border-border-gray bg-white text-charcoal hover:bg-light-gray"
              }`}
            >
              {m.name}
            </Link>
          ))}
        </div>
      </div>

      {/* Session cards */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          暂无组会
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((session) => {
            const si = statusMap[session.status] ?? {
              label: session.status,
              variant: "outline" as const,
            };
            return (
              <Card
                key={session.id}
                className="shadow-card transition-shadow hover:shadow-md"
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <Link
                      href={`/sessions/${session.id}`}
                      className="hover:underline"
                    >
                      <CardTitle className="font-cal text-lg">
                        {session.date.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })}组会
                      </CardTitle>
                    </Link>
                    <div className="flex items-center gap-2">
                      <Badge variant={si.variant}>{si.label}</Badge>
                      {isAdmin && (
                        <SessionActionsMenu
                          sessionId={session.id}
                          currentDate={session.date.toISOString()}
                          status={session.status}
                        />
                      )}
                    </div>
                  </div>
                  <CardDescription className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5" />
                    第{session.weekNumber}周 ·{" "}
                    {session.date.toLocaleDateString("zh-CN", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                      weekday: "short",
                    })}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {session.presentations.map((p) => (
                    <div
                      key={p.order}
                      className="flex items-start gap-2 text-sm"
                    >
                      <Presentation className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <span className="font-medium">
                          {p.presenter.name}
                        </span>
                        <span className="ml-1.5 text-muted-foreground">
                          — {p.paper?.title ?? "待选论文"}
                        </span>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
