"use client";

import { useState } from "react";
import type { Fortune } from "@/lib/fortune";
import { Sparkles, Coffee } from "lucide-react";

export function FortuneCard({ fortune }: { fortune: Fortune }) {
  const [revealed, setRevealed] = useState(false);

  const hitokoto = fortune.hitokoto;
  const hasSource = !!(hitokoto?.from || hitokoto?.author);
  const displayText = hitokoto?.text || fortune.tip;

  return (
    <div className="rounded-xl bg-white shadow-card overflow-hidden">
      {/* 顶部：运势标题行 */}
      <button
        onClick={() => setRevealed((v) => !v)}
        className="w-full text-left"
      >
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-amber-50 p-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
            </div>
            <div className="flex items-center gap-2.5">
              <span className="text-sm text-mid-gray">今日论文运势</span>
              <span className={`font-cal text-lg leading-none ${fortune.luck.color}`}>
                {fortune.luck.name}
              </span>
              <span className="text-xs tracking-wide text-amber-400">
                {"★".repeat(fortune.luck.stars)}
                <span className="text-gray-200">{"★".repeat(5 - fortune.luck.stars)}</span>
              </span>
            </div>
          </div>
          <svg
            className={`h-4 w-4 shrink-0 text-mid-gray/50 transition-transform duration-300 ${revealed ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </div>

        {/* 每日一言 - 横跨全宽的引用条 */}
        <div className="mx-4 mb-4 mt-1 rounded-lg bg-gradient-to-br from-slate-50 via-stone-50 to-amber-50/30 border border-black/[0.04] px-5 py-3.5 relative overflow-hidden">
          {/* 装饰性大引号 */}
          <span
            className="absolute -top-2 left-2 font-serif text-[56px] leading-none select-none pointer-events-none"
            style={{ color: "rgba(217, 169, 99, 0.12)" }}
          >
            &ldquo;
          </span>

          <p className="relative text-[13.5px] leading-relaxed text-charcoal/75 pl-1 line-clamp-2" style={{ fontStyle: "italic" }}>
            {displayText}
          </p>

          {hitokoto && hasSource && (
            <p className="relative mt-1.5 text-[11px] text-mid-gray/70 text-right pr-1">
              —— {hitokoto.author}{hitokoto.author && hitokoto.from ? " · " : ""}<span className="text-mid-gray/50">{hitokoto.from}</span>
            </p>
          )}

          {/* 右下装饰引号 */}
          <span
            className="absolute -bottom-4 right-2 font-serif text-[56px] leading-none select-none pointer-events-none"
            style={{ color: "rgba(217, 169, 99, 0.08)" }}
          >
            &rdquo;
          </span>
        </div>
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

            {/* 今日宜饮 */}
            <div className="rounded-lg bg-light-gray px-4 py-3 text-sm">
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
