"use client";

import { useState } from "react";

interface AchievementDisplay {
  key: string;
  name: string;
  icon: string;
  hint: string;
  description: string;
  hidden: boolean;
  unlocked: boolean;
  unlockedAt: string | null; // ISO string from server
}

export function AchievementBadges({
  achievements,
}: {
  achievements: AchievementDisplay[];
}) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const totalVisible = achievements.filter((a) => a.unlocked || !a.hidden).length;

  // 分为已解锁和未解锁
  const unlocked = achievements.filter((a) => a.unlocked);
  const locked = achievements.filter((a) => !a.unlocked && !a.hidden);
  const hiddenLocked = achievements.filter((a) => !a.unlocked && a.hidden);

  const selected = achievements.find((a) => a.key === selectedKey);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          已解锁 {unlockedCount} / {totalVisible}
          {hiddenLocked.length > 0 && (
            <span className="ml-1 text-xs">
              (+{hiddenLocked.length} 隐藏)
            </span>
          )}
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        {/* 已解锁 */}
        {unlocked.map((a) => (
          <button
            key={a.key}
            onClick={() => setSelectedKey(selectedKey === a.key ? null : a.key)}
            className={`flex flex-col items-center gap-1 rounded-lg p-3 transition-all hover:scale-105 ${
              selectedKey === a.key
                ? "bg-amber-50 ring-2 ring-amber-300"
                : "bg-light-gray hover:bg-amber-50/50"
            }`}
            title={a.name}
          >
            <span className="text-2xl">{a.icon}</span>
            <span className="text-[10px] font-medium text-charcoal max-w-[60px] truncate">
              {a.name}
            </span>
          </button>
        ))}

        {/* 未解锁 (可见) */}
        {locked.map((a) => (
          <button
            key={a.key}
            onClick={() => setSelectedKey(selectedKey === a.key ? null : a.key)}
            className={`flex flex-col items-center gap-1 rounded-lg p-3 transition-all ${
              selectedKey === a.key
                ? "bg-gray-100 ring-2 ring-gray-300"
                : "bg-light-gray hover:bg-gray-100"
            }`}
            title="???"
          >
            <span className="text-2xl grayscale opacity-30">
              {a.icon}
            </span>
            <span className="text-[10px] text-mid-gray max-w-[60px] truncate">
              ???
            </span>
          </button>
        ))}

        {/* 隐藏未解锁 - 显示问号占位 */}
        {hiddenLocked.map((a) => (
          <button
            key={a.key}
            onClick={() => setSelectedKey(selectedKey === a.key ? null : a.key)}
            className="flex flex-col items-center gap-1 rounded-lg bg-light-gray p-3 opacity-50"
            title="隐藏成就"
          >
            <span className="text-2xl">❓</span>
            <span className="text-[10px] text-mid-gray">隐藏</span>
          </button>
        ))}
      </div>

      {/* 选中的成就详情 */}
      {selected && (
        <div className="rounded-lg border border-border-gray bg-white p-4 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-3">
            <span className="text-3xl">{selected.icon}</span>
            <div>
              <h4 className="font-medium text-charcoal">
                {selected.unlocked ? selected.name : "???"}
              </h4>
              <p className="text-sm text-mid-gray">
                {selected.unlocked ? selected.description : selected.hint}
              </p>
              {selected.unlocked && selected.unlockedAt && (
                <p className="mt-1 text-xs text-mid-gray/60">
                  解锁于 {new Date(selected.unlockedAt).toLocaleDateString("zh-CN")}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
