import type { DedupResult } from "@/lib/dedup";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface PaperDedupAlertProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dedup: DedupResult;
  onForceAdd: () => void;
}

export function PaperDedupAlert({
  open,
  onOpenChange,
  dedup,
  onForceAdd,
}: PaperDedupAlertProps) {
  const isExact = dedup.confidence === "exact";

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {isExact ? "论文已存在" : "发现相似论文"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isExact
              ? "数据库中已存在完全匹配的论文："
              : "数据库中存在高度相似的论文："}
          </AlertDialogDescription>
          {dedup.matchedPaper && (
            <p className="rounded-md bg-light-gray p-2 text-sm font-medium text-charcoal">
              {dedup.matchedPaper.title}
            </p>
          )}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>取消</AlertDialogCancel>
          {!isExact && (
            <AlertDialogAction onClick={onForceAdd}>
              确认不同，仍然添加
            </AlertDialogAction>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
