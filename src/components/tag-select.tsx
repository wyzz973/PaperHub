"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const PRESET_TAGS = [
  "CV",
  "NLP",
  "医学影像",
  "多模态",
  "LLM",
  "强化学习",
  "图神经网络",
  "语音",
  "推荐系统",
  "其他",
];

interface TagSelectProps {
  value: string[];
  onChange: (tags: string[]) => void;
}

export function TagSelect({ value, onChange }: TagSelectProps) {
  const [custom, setCustom] = useState("");

  function toggle(tag: string) {
    if (value.includes(tag)) {
      onChange(value.filter((t) => t !== tag));
    } else {
      onChange([...value, tag]);
    }
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      const tag = custom.trim();
      if (tag && !value.includes(tag)) {
        onChange([...value, tag]);
      }
      setCustom("");
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {PRESET_TAGS.map((tag) => (
          <Badge
            key={tag}
            variant={value.includes(tag) ? "default" : "outline"}
            className="cursor-pointer select-none"
            onClick={() => toggle(tag)}
          >
            {tag}
          </Badge>
        ))}
      </div>

      <Input
        placeholder="输入自定义标签后回车"
        value={custom}
        onChange={(e) => setCustom(e.target.value)}
        onKeyDown={handleKeyDown}
        className="h-8 text-sm"
      />

      {value.filter((t) => !PRESET_TAGS.includes(t)).length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value
            .filter((t) => !PRESET_TAGS.includes(t))
            .map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1">
                {tag}
                <X
                  className="size-3 cursor-pointer"
                  onClick={() => toggle(tag)}
                />
              </Badge>
            ))}
        </div>
      )}

      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5 border-t pt-2">
          <span className="text-mid-gray text-xs leading-5">已选:</span>
          {value.map((tag) => (
            <Badge key={tag} variant="default" className="gap-1">
              {tag}
              <X
                className="size-3 cursor-pointer"
                onClick={() => toggle(tag)}
              />
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
