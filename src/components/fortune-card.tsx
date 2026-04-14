"use client";

import { useState } from "react";
import type { Fortune } from "@/lib/fortune";
import { Sparkles, Coffee, ChevronDown } from "lucide-react";

export function FortuneCard({ fortune }: { fortune: Fortune }) {
  const [revealed, setRevealed] = useState(false);

  const hitokoto = fortune.hitokoto;
  const hasSource = !!(hitokoto?.from || hitokoto?.author);
  const displayText = hitokoto?.text || fortune.tip;

  return (
    <div className="rounded-xl overflow-hidden shadow-card">
      {/* 引用区 —— 整张卡片最醒目的部分 */}
      <button
        onClick={() => setRevealed((v) => !v)}
        className="w-full text-left"
      >
        <div
          className="relative px-7 pt-6 pb-5"
          style={{
            background: "linear-gradient(135deg, #fefce8 0%, #fff7ed 40%, #fef3c7 100%)",
          }}
        >
          {/* 背景装饰 */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundImage: `radial-gradient(circle at 20% 80%, rgba(251, 191, 36, 0.08) 0%, transparent 50%),
                               radial-gradient(circle at 80% 20%, rgba(245, 158, 11, 0.06) 0%, transparent 50%)`,
            }}
          />

          {/* 左侧大引号装饰 */}
          <span
            className="absolute top-3 left-4 font-serif select-none pointer-events-none"
            style={{ fontSize: "80px", lineHeight: 1, color: "rgba(217, 169, 99, 0.15)" }}
          >
            &ldquo;
          </span>

          {/* 标题行 */}
          <div className="relative flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span className="text-sm font-medium text-amber-800/60">今日论文运势</span>
              <span className={`font-cal text-lg ${fortune.luck.color}`}>
                {fortune.luck.name}
              </span>
              <span className="text-sm tracking-wider">
                <span className="text-amber-400">{"★".repeat(fortune.luck.stars)}</span>
                <span className="text-amber-200">{"★".repeat(5 - fortune.luck.stars)}</span>
              </span>
            </div>
            <ChevronDown
              className={`h-4 w-4 text-amber-400 transition-transform duration-300 ${revealed ? "rotate-180" : ""}`}
            />
          </div>

          {/* 引言主体 */}
          <p className="relative text-lg leading-[1.8] text-amber-950/70 pl-2 pr-4 line-clamp-2" style={{ fontStyle: "italic" }}>
            {displayText}
          </p>

          {/* 出处 */}
          {hitokoto && hasSource && (
            <p className="relative mt-3 text-[13px] text-amber-700/50 text-right pr-2">
              —— {hitokoto.author}
              {hitokoto.author && hitokoto.from ? " · " : ""}
              <span className="text-amber-700/40">{hitokoto.from}</span>
            </p>
          )}

          {/* 右下引号 */}
          <span
            className="absolute bottom-1 right-5 font-serif select-none pointer-events-none"
            style={{ fontSize: "80px", lineHeight: 1, color: "rgba(217, 169, 99, 0.1)" }}
          >
            &rdquo;
          </span>
        </div>
      </button>

      {/* 展开详情 */}
      <div
        className={`grid transition-all duration-300 ease-in-out bg-white ${
          revealed ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-6 py-5 space-y-4">
            {/* 宜 */}
            <div>
              <div className="flex items-center gap-1.5 mb-2.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-red-100 text-xs font-bold text-red-600">
                  宜
                </span>
                <span className="text-xs text-mid-gray">适合做的事</span>
              </div>
              <div className="space-y-2">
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
              <div className="flex items-center gap-1.5 mb-2.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-gray-800 text-xs font-bold text-white">
                  忌
                </span>
                <span className="text-xs text-mid-gray">不宜做的事</span>
              </div>
              <div className="space-y-2">
                {fortune.badList.map((item) => (
                  <div key={item.name} className="flex items-start gap-2 text-sm">
                    <span className="shrink-0 font-medium text-charcoal">{item.name}</span>
                    <span className="text-mid-gray">— {item.reason}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* 今日宜饮 */}
            <div className="rounded-lg bg-amber-50/50 border border-amber-100/50 px-4 py-3 text-sm">
              <div className="flex items-center gap-2">
                <Coffee className="h-3.5 w-3.5 shrink-0 text-amber-600" />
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
