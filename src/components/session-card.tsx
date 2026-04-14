import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { CalendarDays, FileText, Presentation } from "lucide-react";

interface PresentationItem {
  order: number;
  presenterName: string;
  paperTitle?: string | null;
  hasPpt: boolean;
}

interface SessionCardProps {
  id: string;
  date: Date;
  weekNumber: number;
  status: string;
  presentations: PresentationItem[];
}

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  SCHEDULED: { label: "已排期", variant: "outline" },
  COMPLETED: { label: "已完成", variant: "default" },
  CANCELLED: { label: "已取消", variant: "secondary" },
};

export function SessionCard({
  id,
  date,
  weekNumber,
  status,
  presentations,
}: SessionCardProps) {
  const statusInfo = statusMap[status] ?? { label: status, variant: "outline" as const };

  return (
    <Link href={`/sessions/${id}`} className="block">
      <Card className="shadow-card transition-shadow hover:shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="font-cal text-lg">
              {date.toLocaleDateString("zh-CN", { month: "long", day: "numeric" })}组会
            </CardTitle>
            <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
          </div>
          <CardDescription className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" />
            第{weekNumber}周 ·{" "}
            {date.toLocaleDateString("zh-CN", {
              year: "numeric",
              month: "long",
              day: "numeric",
              weekday: "short",
            })}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {presentations.length === 0 && (
            <p className="text-sm text-muted-foreground">暂无汇报安排</p>
          )}
          {presentations.map((p) => (
            <div
              key={p.order}
              className="flex items-start gap-2 text-sm"
            >
              <Presentation className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <span className="font-medium">{p.presenterName}</span>
                {p.paperTitle ? (
                  <span className="ml-1.5 text-muted-foreground">
                    — {p.paperTitle}
                  </span>
                ) : (
                  <span className="ml-1.5 text-muted-foreground">
                    — 待选论文
                  </span>
                )}
              </div>
              {p.hasPpt && (
                <FileText className="mt-0.5 size-3.5 shrink-0 text-green-600" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </Link>
  );
}
