"use client";

import { useEffect, useState, useRef } from "react";
import type { SeasonalTheme } from "@/lib/seasonal";

// ========== 飘雪效果 (元旦/圣诞) ==========

function SnowOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    const flakes: { x: number; y: number; r: number; speed: number; wind: number }[] = [];

    function resize() {
      canvas!.width = window.innerWidth;
      canvas!.height = window.innerHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    // 初始化雪花
    for (let i = 0; i < 60; i++) {
      flakes.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: 1.5 + Math.random() * 3,
        speed: 0.5 + Math.random() * 1.5,
        wind: (Math.random() - 0.5) * 0.5,
      });
    }

    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      ctx!.fillStyle = "rgba(255, 255, 255, 0.8)";
      for (const f of flakes) {
        ctx!.beginPath();
        ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx!.fill();
        f.y += f.speed;
        f.x += f.wind;
        if (f.y > canvas!.height) {
          f.y = -5;
          f.x = Math.random() * canvas!.width;
        }
        if (f.x > canvas!.width) f.x = 0;
        if (f.x < 0) f.x = canvas!.width;
      }
      animId = requestAnimationFrame(draw);
    }
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[9999]"
    />
  );
}

// ========== 烟花效果 (春节) ==========

function FireworkOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    interface Particle {
      x: number; y: number; vx: number; vy: number;
      alpha: number; color: string; size: number;
    }

    const particles: Particle[] = [];
    const colors = ["#ff0000", "#ff6600", "#ffcc00", "#ff3366", "#ff9900", "#ffdd44"];

    function explode(cx: number, cy: number) {
      const color = colors[Math.floor(Math.random() * colors.length)];
      for (let i = 0; i < 30; i++) {
        const angle = (Math.PI * 2 * i) / 30;
        const speed = 2 + Math.random() * 3;
        particles.push({
          x: cx, y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          color,
          size: 2 + Math.random() * 2,
        });
      }
    }

    let lastFirework = 0;
    function draw(time: number) {
      ctx!.fillStyle = "rgba(0, 0, 0, 0.1)";
      ctx!.fillRect(0, 0, canvas!.width, canvas!.height);

      // 定期发射烟花
      if (time - lastFirework > 1500 + Math.random() * 2000) {
        explode(
          canvas!.width * 0.2 + Math.random() * canvas!.width * 0.6,
          canvas!.height * 0.1 + Math.random() * canvas!.height * 0.4,
        );
        lastFirework = time;
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05; // 重力
        p.alpha -= 0.015;
        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx!.globalAlpha = p.alpha;
        ctx!.fillStyle = p.color;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      animId = requestAnimationFrame(draw);
    }

    // 初始延迟后开始
    const timer = setTimeout(() => {
      draw(0);
    }, 500);

    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[9999]"
      style={{ mixBlendMode: "screen" }}
    />
  );
}

// ========== 撒花效果 (毕业季) ==========

function ConfettiOverlay() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const pieces: {
      x: number; y: number; r: number;
      vx: number; vy: number; spin: number;
      color: string; w: number; h: number;
    }[] = [];

    const confettiColors = [
      "#f44336", "#e91e63", "#9c27b0", "#673ab7",
      "#3f51b5", "#2196f3", "#00bcd4", "#4caf50",
      "#ffeb3b", "#ff9800", "#ff5722",
    ];

    for (let i = 0; i < 50; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -20 - Math.random() * canvas.height * 0.5,
        r: Math.random() * Math.PI * 2,
        vx: (Math.random() - 0.5) * 2,
        vy: 1 + Math.random() * 2,
        spin: (Math.random() - 0.5) * 0.1,
        color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        w: 6 + Math.random() * 6,
        h: 4 + Math.random() * 4,
      });
    }

    function draw() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      for (const p of pieces) {
        ctx!.save();
        ctx!.translate(p.x, p.y);
        ctx!.rotate(p.r);
        ctx!.fillStyle = p.color;
        ctx!.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx!.restore();

        p.y += p.vy;
        p.x += p.vx;
        p.r += p.spin;
        p.vx += (Math.random() - 0.5) * 0.1;

        if (p.y > canvas!.height + 20) {
          p.y = -20;
          p.x = Math.random() * canvas!.width;
        }
      }
      animId = requestAnimationFrame(draw);
    }
    draw();

    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-[9999]"
    />
  );
}

// ========== 横幅消息 ==========

function SeasonalBanner({ message, emoji }: { message: string; emoji: string }) {
  const [visible, setVisible] = useState(true);

  if (!visible) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[9998] flex items-center justify-center bg-gradient-to-r from-red-500 to-amber-500 px-4 py-2 text-sm text-white">
      <span>{emoji} {message}</span>
      <button
        onClick={() => setVisible(false)}
        className="ml-4 rounded px-2 py-0.5 text-xs hover:bg-white/20"
      >
        关闭
      </button>
    </div>
  );
}

// ========== 愚人节效果 ==========

function AprilFoolsOverlay() {
  useEffect(() => {
    document.body.style.transform = "rotate(0.8deg)";
    document.body.style.transition = "transform 10s ease";
    return () => {
      document.body.style.transform = "";
      document.body.style.transition = "";
    };
  }, []);

  return (
    <SeasonalBanner
      emoji="🤡"
      message="今天的论文标题可能不太对劲..."
    />
  );
}

// ========== 中秋效果 ==========

function MidAutumnOverlay() {
  return (
    <>
      <div
        className="pointer-events-none fixed top-4 right-8 z-[9999] text-6xl opacity-30"
        style={{ filter: "drop-shadow(0 0 20px rgba(255, 200, 50, 0.5))" }}
      >
        🌕
      </div>
      <SeasonalBanner
        emoji="🥮"
        message="中秋快乐！花好月圆，科研顺利"
      />
    </>
  );
}

// ========== 主组件 ==========

export function SeasonalOverlay({ theme }: { theme: SeasonalTheme }) {
  // 尊重 prefers-reduced-motion
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  if (!theme) return null;

  // 减少动画模式下只显示横幅
  if (reducedMotion) {
    const banners: Record<string, { emoji: string; message: string }> = {
      "spring-festival": { emoji: "🧨", message: "新春快乐！万事如意，论文多中" },
      "mid-autumn": { emoji: "🥮", message: "中秋快乐！花好月圆，科研顺利" },
      "april-fools": { emoji: "🤡", message: "今天的论文标题可能不太对劲..." },
      "new-year": { emoji: "🎄", message: "节日快乐！新的一年，paper 多多" },
      "graduation": { emoji: "🎓", message: "毕业季快乐！前程似锦" },
      "teachers-day": { emoji: "🌹", message: "教师节快乐！感谢导师的辛勤指导" },
    };
    const banner = banners[theme];
    return banner ? <SeasonalBanner {...banner} /> : null;
  }

  switch (theme) {
    case "spring-festival":
      return (
        <>
          <FireworkOverlay />
          <SeasonalBanner emoji="🧨" message="新春快乐！万事如意，论文多中" />
        </>
      );
    case "mid-autumn":
      return <MidAutumnOverlay />;
    case "april-fools":
      return <AprilFoolsOverlay />;
    case "new-year":
      return (
        <>
          <SnowOverlay />
          <SeasonalBanner emoji="🎄" message="节日快乐！新的一年，paper 多多" />
        </>
      );
    case "graduation":
      return (
        <>
          <ConfettiOverlay />
          <SeasonalBanner emoji="🎓" message="毕业季快乐！前程似锦" />
        </>
      );
    case "teachers-day":
      return (
        <SeasonalBanner emoji="🌹" message="教师节快乐！感谢导师的辛勤指导" />
      );
    default:
      return null;
  }
}
