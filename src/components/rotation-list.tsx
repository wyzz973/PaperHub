"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, MoreVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import {
  reorderRotation,
  toggleRotationActive,
  removeFromRotation,
  addToRotation,
} from "@/actions/schedule";

export interface RotationItem {
  id: string;
  userId: string;
  userName: string;
  order: number;
  userStatus: string;
  isActive: boolean;
  lastPresentation: string | null;
}

interface RotationListProps {
  items: RotationItem[];
  nextPresenterId: string | null;
  isAdmin: boolean;
  availableMembers: { id: string; name: string }[];
}

const statusMap: Record<
  string,
  { label: string; variant: "default" | "secondary" | "outline" }
> = {
  ACTIVE: { label: "在读", variant: "default" },
  ON_LEAVE: { label: "休假", variant: "secondary" },
  GRADUATED: { label: "毕业", variant: "outline" },
};

function SortableItem({
  item,
  index,
  isNext,
  isAdmin,
}: {
  item: RotationItem;
  index: number;
  isNext: boolean;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const statusInfo = statusMap[item.userStatus] ?? {
    label: item.userStatus,
    variant: "outline" as const,
  };

  const isPaused = !item.isActive;

  async function handleToggle() {
    await toggleRotationActive(item.id, !item.isActive);
    router.refresh();
  }

  async function handleRemove() {
    await removeFromRotation(item.id);
    setConfirmRemove(false);
    router.refresh();
  }

  return (
    <>
      <div
        ref={setNodeRef}
        style={style}
        className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${
          isDragging ? "z-50 shadow-lg opacity-90" : ""
        } ${isNext ? "border-blue-500 bg-blue-50 border-2 relative" : "bg-card"} ${
          isPaused ? "opacity-50" : ""
        }`}
      >
        {isNext && (
          <span className="absolute -top-2.5 left-3 bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded">
            当前轮次
          </span>
        )}
        {isAdmin && (
          <button
            type="button"
            className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" />
          </button>
        )}
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-medium ${
            isNext
              ? "bg-blue-600 text-white"
              : isPaused
                ? "bg-muted text-muted-foreground"
                : "bg-primary/10 text-primary"
          }`}
        >
          {isPaused ? "—" : index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <span className="text-sm font-medium">{item.userName}</span>
          {item.lastPresentation && (
            <p className="text-[11px] text-muted-foreground">
              上次汇报：{item.lastPresentation}
            </p>
          )}
          {isPaused && (
            <p className="text-[11px] text-muted-foreground">已暂停轮次</p>
          )}
        </div>
        <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
        {isAdmin && (
          <DropdownMenu>
            <DropdownMenuTrigger className="rounded-md p-1 hover:bg-muted">
              <MoreVertical className="size-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleToggle}>
                {item.isActive ? "暂停轮次" : "恢复轮次"}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() =>
                  router.push(`/members/${item.userId}`)
                }
              >
                查看详情
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => setConfirmRemove(true)}
              >
                移出排班
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <AlertDialog open={confirmRemove} onOpenChange={setConfirmRemove}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              确认将 {item.userName} 移出排班？
            </AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleRemove}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              确认移出
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export function RotationList({
  items: initialItems,
  nextPresenterId,
  isAdmin,
  availableMembers,
}: RotationListProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor),
  );

  // Track active-only index for display numbering
  let activeIndex = 0;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setItems((prev) => {
      const oldIndex = prev.findIndex((i) => i.id === active.id);
      const newIndex = prev.findIndex((i) => i.id === over.id);
      return arrayMove(prev, oldIndex, newIndex);
    });
    setHasChanges(true);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const orderedIds = items.map((item) => item.id);
      await reorderRotation(orderedIds);
      setHasChanges(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMember(userId: string) {
    await addToRotation(userId);
    setAddOpen(false);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {isAdmin && (
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAddOpen(true)}
            disabled={availableMembers.length === 0}
          >
            + 添加成员
          </Button>
        </div>
      )}

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        modifiers={[]}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {items.map((item) => {
              const isNext = item.userId === nextPresenterId;
              const displayIndex = item.isActive ? activeIndex++ : -1;
              return (
                <SortableItem
                  key={item.id}
                  item={item}
                  index={displayIndex}
                  isNext={isNext}
                  isAdmin={isAdmin}
                />
              );
            })}
          </div>
        </SortableContext>
      </DndContext>

      {hasChanges && (
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? "保存中..." : "保存排序"}
        </Button>
      )}

      {/* Add member dialog */}
      <AlertDialog open={addOpen} onOpenChange={setAddOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>添加成员到排班</AlertDialogTitle>
          </AlertDialogHeader>
          <div className="space-y-2 py-2">
            {availableMembers.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                所有活跃成员已在排班中
              </p>
            ) : (
              availableMembers.map((m) => (
                <Button
                  key={m.id}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleAddMember(m.id)}
                >
                  {m.name}
                </Button>
              ))
            )}
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>关闭</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
