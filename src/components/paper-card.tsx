import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const STATUS_MAP: Record<
  string,
  { label: string; variant: "outline" | "default" | "secondary" }
> = {
  PENDING: { label: "待汇报", variant: "outline" },
  RECOMMENDED: { label: "推荐", variant: "default" },
  CLAIMED: { label: "已认领", variant: "secondary" },
  PRESENTED: { label: "已汇报", variant: "secondary" },
};

interface PaperCardProps {
  id: string;
  title: string;
  authors: string;
  venue?: string | null;
  year?: number | null;
  tags: string[];
  poolStatus: string;
  addedByName: string;
}

export function PaperCard({
  id,
  title,
  authors,
  venue,
  year,
  tags,
  poolStatus,
  addedByName,
}: PaperCardProps) {
  const status = STATUS_MAP[poolStatus] ?? STATUS_MAP.PENDING;

  return (
    <Link href={`/papers/${id}`} className="block">
      <div data-paper-card className="rounded-xl bg-card p-4 shadow-card transition-shadow hover:shadow-card-hover">
        <div className="mb-2 flex items-start justify-between gap-2">
          <h3 className="font-cal text-charcoal line-clamp-2 text-sm font-semibold leading-snug">
            {title}
          </h3>
          <Badge variant={status.variant} className="shrink-0">
            {status.label}
          </Badge>
        </div>

        {authors && (
          <p className="text-mid-gray mb-2 line-clamp-1 text-xs">{authors}</p>
        )}

        <div className="flex items-center gap-2 text-xs text-mid-gray">
          {venue && <span>{venue}</span>}
          {venue && year && <span>&middot;</span>}
          {year && <span>{year}</span>}
        </div>

        {tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-[10px]">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        <p className="text-mid-gray mt-3 text-[11px]">
          添加者: {addedByName}
        </p>
      </div>
    </Link>
  );
}
