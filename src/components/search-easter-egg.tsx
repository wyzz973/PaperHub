"use client";

import { useEffect, useRef, useState, useCallback } from "react";

// ========== 彩蛋效果定义 ==========

interface EasterEgg {
  match: (q: string) => boolean;
  effect: (container: HTMLDivElement) => (() => void) | void;
  toast?: string;
}

/** 创建飘落动画元素 */
function createFallingElements(
  container: HTMLDivElement,
  content: string[],
  count: number,
  duration: number,
) {
  const elements: HTMLDivElement[] = [];
  for (let i = 0; i < count; i++) {
    const el = document.createElement("div");
    el.textContent = content[i % content.length];
    el.style.cssText = `
      position: fixed;
      top: -40px;
      left: ${Math.random() * 100}vw;
      font-size: ${14 + Math.random() * 16}px;
      opacity: ${0.4 + Math.random() * 0.6};
      pointer-events: none;
      z-index: 9999;
      animation: easterEggFall ${3 + Math.random() * 4}s linear ${Math.random() * 2}s forwards;
    `;
    container.appendChild(el);
    elements.push(el);
  }
  const timer = setTimeout(() => {
    elements.forEach((el) => el.remove());
  }, (duration + 1) * 1000);
  return () => {
    clearTimeout(timer);
    elements.forEach((el) => el.remove());
  };
}

const EASTER_EGGS: EasterEgg[] = [
  // P=NP
  {
    match: (q) => /^p\s*=\s*np$/i.test(q),
    toast: "🏆 恭喜你解决了千禧年难题！奖金：$1,000,000（请联系 Clay Mathematics Institute 领取）",
    effect: () => {},
  },

  // 秃头 / 脱发
  {
    match: (q) => /秃头|脱发|掉头发/.test(q),
    effect: (container) => {
      const hairs = ["💇", "💇‍♂️", "💇‍♀️", "〰️", "🧑‍🦲"];
      return createFallingElements(container, hairs, 30, 7);
    },
  },

  // 延毕
  {
    match: (q) => /延毕|延期毕业/.test(q),
    effect: (container) => {
      const bar = document.createElement("div");
      bar.style.cssText = `
        position: fixed; top: 0; left: 0; right: 0; height: 4px;
        background: #e5e7eb; z-index: 9999; pointer-events: none;
      `;
      const fill = document.createElement("div");
      fill.style.cssText = `
        height: 100%; background: linear-gradient(90deg, #3b82f6, #8b5cf6);
        width: 0%; transition: width 3s ease-out;
      `;
      bar.appendChild(fill);
      container.appendChild(bar);

      const label = document.createElement("div");
      label.style.cssText = `
        position: fixed; top: 8px; left: 50%; transform: translateX(-50%);
        font-size: 12px; color: #6b7280; z-index: 9999; pointer-events: none;
        background: white; padding: 2px 8px; border-radius: 4px;
        box-shadow: 0 1px 3px rgba(0,0,0,0.1);
      `;
      container.appendChild(label);

      let progress = 0;
      let cycle = 0;
      const maxCycles = 3;

      function animate() {
        fill.style.transition = "width 3s ease-out";
        fill.style.width = "99%";
        label.textContent = `毕业进度：加载中...`;

        setTimeout(() => {
          progress = 99;
          label.textContent = `毕业进度：99%（永远差那1%）`;

          setTimeout(() => {
            cycle++;
            if (cycle < maxCycles) {
              fill.style.transition = "none";
              fill.style.width = "0%";
              label.textContent = "毕业进度：重新计算中...";
              setTimeout(animate, 500);
            }
          }, 2000);
        }, 3000);
      }

      animate();

      const timer = setTimeout(() => {
        bar.remove();
        label.remove();
      }, 18000);

      return () => {
        clearTimeout(timer);
        bar.remove();
        label.remove();
      };
    },
  },

  // 导师
  {
    match: (q) => q === "导师" || q === "老师" || q === "advisor",
    effect: (container) => {
      const stamp = document.createElement("div");
      stamp.textContent = "需 要 修 改";
      stamp.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-15deg);
        font-size: 48px; font-weight: bold; color: rgba(220, 38, 38, 0.3);
        border: 4px solid rgba(220, 38, 38, 0.3); padding: 12px 24px;
        border-radius: 8px; z-index: 9999; pointer-events: none;
        animation: easterEggStamp 0.3s ease-out;
      `;
      container.appendChild(stamp);
      const timer = setTimeout(() => stamp.remove(), 4000);
      return () => { clearTimeout(timer); stamp.remove(); };
    },
  },

  // 科研狗
  {
    match: (q) => /科研狗|research dog/.test(q),
    effect: (container) => {
      const dog = document.createElement("div");
      dog.textContent = "🐕";
      dog.style.cssText = `
        position: fixed; bottom: 20px; left: -50px;
        font-size: 32px; z-index: 9999; pointer-events: none;
        animation: easterEggDogWalk 6s linear forwards;
      `;
      container.appendChild(dog);
      const timer = setTimeout(() => dog.remove(), 7000);
      return () => { clearTimeout(timer); dog.remove(); };
    },
  },

  // coffee
  {
    match: (q) => /^coffee$|^咖啡$/.test(q),
    toast: "☕ 咖啡是科研的第一生产力！建议来一杯再继续搜索",
    effect: () => {},
  },

  // 42
  {
    match: (q) => q === "42",
    toast: "🌌 The Answer to Life, the Universe and Everything — Douglas Adams",
    effect: () => {},
  },

  // LaTeX → Comic Sans
  {
    match: (q) => /^latex$/i.test(q),
    effect: () => {
      document.body.style.fontFamily = '"Comic Sans MS", "Comic Sans", cursive';
      const timer = setTimeout(() => {
        document.body.style.fontFamily = "";
      }, 4000);
      return () => {
        clearTimeout(timer);
        document.body.style.fontFamily = "";
      };
    },
    toast: "🎨 LaTeX 的反面是... Comic Sans！",
  },

  // 改需求
  {
    match: (q) => /改需求|需求变更/.test(q),
    effect: () => {
      const cards = document.querySelectorAll<HTMLElement>("[data-paper-card]");
      if (cards.length === 0) return;
      let shuffles = 0;
      const maxShuffles = 6;
      const interval = setInterval(() => {
        cards.forEach((card) => {
          card.style.transition = "transform 0.3s ease";
          card.style.transform = `translateX(${(Math.random() - 0.5) * 20}px) rotate(${(Math.random() - 0.5) * 4}deg)`;
        });
        shuffles++;
        if (shuffles >= maxShuffles) {
          clearInterval(interval);
          cards.forEach((card) => {
            card.style.transform = "";
          });
        }
      }, 400);
      return () => {
        clearInterval(interval);
        cards.forEach((card) => {
          card.style.transform = "";
        });
      };
    },
    toast: "🔄 需求又变了！论文们都在瑟瑟发抖...",
  },

  // 996
  {
    match: (q) => q === "996",
    effect: () => {
      const overlay = document.createElement("div");
      overlay.style.cssText = `
        position: fixed; inset: 0; z-index: 9998; pointer-events: none;
        background: rgba(0, 0, 0, 0); transition: background 3s ease;
      `;
      const clock = document.createElement("div");
      clock.textContent = "🕘 21:00";
      clock.style.cssText = `
        position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);
        font-size: 48px; color: white; z-index: 9999; pointer-events: none;
        opacity: 0; transition: opacity 2s ease 1s;
      `;
      document.body.appendChild(overlay);
      document.body.appendChild(clock);

      requestAnimationFrame(() => {
        overlay.style.background = "rgba(0, 0, 0, 0.6)";
        clock.style.opacity = "1";
      });

      const timer = setTimeout(() => {
        overlay.style.background = "rgba(0, 0, 0, 0)";
        clock.style.opacity = "0";
        setTimeout(() => { overlay.remove(); clock.remove(); }, 2000);
      }, 5000);

      return () => { clearTimeout(timer); overlay.remove(); clock.remove(); };
    },
  },
];

// ========== CSS 动画注入 ==========

const ANIMATION_CSS = `
@keyframes easterEggFall {
  0% { transform: translateY(0) rotate(0deg); }
  100% { transform: translateY(110vh) rotate(720deg); }
}
@keyframes easterEggStamp {
  0% { transform: translate(-50%, -50%) rotate(-15deg) scale(3); opacity: 0; }
  100% { transform: translate(-50%, -50%) rotate(-15deg) scale(1); opacity: 1; }
}
@keyframes easterEggDogWalk {
  0% { left: -50px; }
  50% { left: 50vw; transform: scaleX(1); }
  51% { transform: scaleX(-1); }
  100% { left: calc(100vw + 50px); transform: scaleX(-1); }
}
`;

// ========== 组件 ==========

export function SearchEasterEgg({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // 注入动画 CSS
  useEffect(() => {
    if (document.getElementById("easter-egg-css")) return;
    const style = document.createElement("style");
    style.id = "easter-egg-css";
    style.textContent = ANIMATION_CSS;
    document.head.appendChild(style);
  }, []);

  const checkEasterEgg = useCallback((query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return;

    // 清理上一个效果
    cleanupRef.current?.();
    cleanupRef.current = null;
    setToastMsg(null);

    for (const egg of EASTER_EGGS) {
      if (egg.match(q)) {
        if (egg.toast) {
          setToastMsg(egg.toast);
          setTimeout(() => setToastMsg(null), 5000);
        }
        if (containerRef.current && egg.effect) {
          const cleanup = egg.effect(containerRef.current);
          if (typeof cleanup === "function") {
            cleanupRef.current = cleanup;
          }
        }
        break;
      }
    }
  }, []);

  // 监听 form 提交
  useEffect(() => {
    const form = containerRef.current?.querySelector("form");
    if (!form) return;

    const handler = () => {
      const input = form.querySelector<HTMLInputElement>("input[name='q']");
      if (input) checkEasterEgg(input.value);
    };

    form.addEventListener("submit", handler);
    return () => form.removeEventListener("submit", handler);
  }, [checkEasterEgg]);

  return (
    <div ref={containerRef} className="relative">
      {children}

      {/* Toast 消息 */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] animate-in slide-in-from-bottom-4 fade-in duration-300">
          <div className="rounded-lg bg-charcoal px-5 py-3 text-sm text-white shadow-lg max-w-md text-center">
            {toastMsg}
          </div>
        </div>
      )}
    </div>
  );
}
