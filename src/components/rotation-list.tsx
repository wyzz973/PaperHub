"use client";

import { useState } from "react";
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
import { GripVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { reorderRotation } from "@/actions/schedule";

interface RotationItem {
  id: string;
  userId: string;
  userName: string;
  order: number;
  userStatus: string;
}

interface RotationListProps {
  items: RotationItem[];
}

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  ACTIVE: { label: "在读", variant: "default" },
  ON_LEAVE: { label: "休假", variant: "secondary" },
  GRADUATED: { label: "毕业", variant: "outline" },
};

function SortableItem({ item, index }: { item: RotationItem; index: number }) {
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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 ${
        isDragging ? "z-50 shadow-lg opacity-90" : ""
      }`}
    >
      <button
        type="button"
        className="cursor-grab touch-none text-muted-foreground hover:text-foreground"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
        {index + 1}
      </span>
      <span className="flex-1 text-sm font-medium">{item.userName}</span>
      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
    </div>
  );
}

export function RotationList({ items: initialItems }: RotationListProps) {
  const [items, setItems] = useState(initialItems);
  const [hasChanges, setHasChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor),
  );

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
      const orderedUserIds = items.map((item) => item.id);
      await reorderRotation(orderedUserIds);
      setHasChanges(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-3">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
        modifiers={[]}
      >
        <SortableContext items={items} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {items.map((item, index) => (
              <SortableItem key={item.id} item={item} index={index} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {hasChanges && (
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving ? "保存中..." : "保存排序"}
        </Button>
      )}
    </div>
  );
}
