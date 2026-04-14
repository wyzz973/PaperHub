"use client";

import { useState } from "react";
import type { Fortune } from "@/lib/fortune";
import { Sparkles, Coffee, Quote } from "lucide-react";

export function FortuneCard({ fortune }: { fortune: Fortune }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <div className="rounded-xl bg-white shadow-card overflow-hidden">
      {/* Header - 始终可见 */}
      <button
        onClick={() => setRevealed((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-light-gray/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-amber-50 p-2.5">
            <Sparkles className="h-5 w-5 text-amber-500" />
          </div>
          <div>
            <p className="text-sm text-mid-gray">今日论文运势</p>
            <div className="flex items-center gap-2">
              <span className={`font-cal text-xl ${fortune.luck.color}`}>
                {fortune.luck.name}
              </span>
              <span className="text-sm">
                {"★".repeat(fortune.luck.stars)}
                {"☆".repeat(5 - fortune.luck.stars)}
              </span>
            </div>
          </div>
        </div>
        <svg
          className={`h-4 w-4 text-mid-gray transition-transform duration-300 ${revealed ? "rotate-180" : ""}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* 详情 - 展开动画 */}
      <div
        className={`grid transition-all duration-300 ease-in-out ${
          revealed ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="border-t border-border-gray px-5 py-4 space-y-4">
            {/* 宜 */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-red-100 text-xs font-bold text-red-600">
                  宜
                </span>
                <span className="text-xs text-mid-gray">适合做的事</span>
              </div>
              <div className="space-y-1.5">
                {fortune.goodList.map((item) => (
                  <div key={item.name} className="flex items-start gap-2 text-sm">
                    <span className="shrink-0 font-medium text-charcoal">{item.name}</span>
                    <span className="text-mid-gray">— {item.reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 忌 */}
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-gray-800 text-xs font-bold text-white">
                  忌
                </span>
                <span className="text-xs text-mid-gray">不宜做的事</span>
              </div>
              <div className="space-y-1.5">
                {fortune.badList.map((item) => (
                  <div key={item.name} className="flex items-start gap-2 text-sm">
                    <span className="shrink-0 font-medium text-charcoal">{item.name}</span>
                    <span className="text-mid-gray">— {item.reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 每日一言 + 建议 */}
            <div className="flex flex-col gap-2.5 rounded-lg bg-light-gray px-4 py-3 text-sm">
              {fortune.hitokoto ? (
                <div className="flex items-start gap-2">
                  <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500" />
                  <div>
                    <span className="text-charcoal italic">{fortune.hitokoto.text}</span>
                    {(fortune.hitokoto.from || fortune.hitokoto.author) && (
                      <span className="ml-1.5 text-xs text-mid-gray">
                        —— {fortune.hitokoto.author}{fortune.hitokoto.author && fortune.hitokoto.from ? "·" : ""}{fortune.hitokoto.from}
                      </span>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span className="text-charcoal">{fortune.tip}</span>
                </div>
              )}
              <div className="flex items-center gap-2">
                <Coffee className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span className="text-charcoal">
                  今日宜饮：<span className="font-medium">{fortune.drink}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
