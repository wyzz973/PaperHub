import { prisma } from "@/lib/prisma";

// ========== 成就定义 ==========

export interface AchievementDef {
  key: string;
  name: string;
  icon: string;
  hint: string;          // 未解锁时的模糊提示
  description: string;   // 解锁后的完整说明
  hidden: boolean;       // 是否在成就列表中隐藏
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    key: "ice_breaker",
    name: "破冰者",
    icon: "🧊",
    hint: "万事开头难...",
    description: "添加了第 1 篇论文到论文池",
    hidden: false,
  },
  {
    key: "paper_collector_10",
    name: "文献达人",
    icon: "📚",
    hint: "积少成多，聚沙成塔",
    description: "累计添加 10 篇论文",
    hidden: false,
  },
  {
    key: "paper_collector_50",
    name: "论文收割机",
    icon: "🏭",
    hint: "你已经停不下来了...",
    description: "累计添加 50 篇论文",
    hidden: true,
  },
  {
    key: "night_owl",
    name: "夜猫子",
    icon: "🦉",
    hint: "夜深人静的时候...",
    description: "在凌晨 2-5 点进行了操作",
    hidden: false,
  },
  {
    key: "streak_3",
    name: "连续汇报王",
    icon: "🔥",
    hint: "坚持就是胜利",
    description: "连续 3 次组会都有汇报",
    hidden: false,
  },
  {
    key: "polymath",
    name: "全能选手",
    icon: "🌟",
    hint: "不要把鸡蛋放在一个篮子里",
    description: "汇报论文涉及 5+ 个不同研究方向",
    hidden: false,
  },
  {
    key: "doi_detective",
    name: "DOI 侦探",
    icon: "🔍",
    hint: "每篇论文都有它的身份证",
    description: "添加 5 篇带 DOI 的论文",
    hidden: false,
  },
  {
    key: "full_stack",
    name: "全流程达人",
    icon: "🏆",
    hint: "从头到尾，一条龙",
    description: "完成 添加论文→汇报→上传PPT 全流程",
    hidden: false,
  },
  {
    key: "first_ppt",
    name: "PPT 大师",
    icon: "📊",
    hint: "好的汇报从好的PPT开始",
    description: "上传了第一份汇报 PPT",
    hidden: false,
  },
  {
    key: "veteran",
    name: "元老",
    icon: "👑",
    hint: "德高望重，经验丰富",
    description: "累计汇报次数达到 20 次",
    hidden: true,
  },
  {
    key: "speed_reader",
    name: "速读者",
    icon: "⚡",
    hint: "快！再快一点！",
    description: "一周内添加了 3 篇论文",
    hidden: true,
  },
  {
    key: "early_bird",
    name: "早起的鸟儿",
    icon: "🐦",
    hint: "一日之计在于晨",
    description: "在早上 6-7 点进行了操作",
    hidden: true,
  },
];

export const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((a) => [a.key, a]));

// ========== 检测逻辑 ==========

type CheckContext = {
  userId: string;
  event: string;
  hour?: number;
};

/**
 * 在 server action 中调用，检测并解锁成就
 * 返回新解锁的成就列表
 */
export async function checkAchievements(ctx: CheckContext): Promise<AchievementDef[]> {
  const { userId, event } = ctx;
  const hour = ctx.hour ?? new Date().getHours();
  const newlyUnlocked: AchievementDef[] = [];

  // 获取已解锁的成就
  const existing = await prisma.userAchievement.findMany({
    where: { userId },
    select: { key: true },
  });
  const unlocked = new Set(existing.map((e) => e.key));

  async function tryUnlock(key: string): Promise<boolean> {
    if (unlocked.has(key)) return false;
    const def = ACHIEVEMENT_MAP.get(key);
    if (!def) return false;
    try {
      await prisma.userAchievement.create({
        data: { userId, key },
      });
      newlyUnlocked.push(def);
      unlocked.add(key);
      return true;
    } catch {
      // unique constraint violation = already unlocked (race condition)
      return false;
    }
  }

  // ---- 时间类成就 ----
  if (hour >= 2 && hour < 5) {
    await tryUnlock("night_owl");
  }
  if (hour >= 6 && hour < 7) {
    await tryUnlock("early_bird");
  }

  // ---- 论文添加类 ----
  if (event === "paper_added") {
    const paperCount = await prisma.paper.count({ where: { addedById: userId } });
    if (paperCount >= 1) await tryUnlock("ice_breaker");
    if (paperCount >= 10) await tryUnlock("paper_collector_10");
    if (paperCount >= 50) await tryUnlock("paper_collector_50");

    // DOI 侦探
    const doiCount = await prisma.paper.count({
      where: { addedById: userId, doi: { not: null } },
    });
    if (doiCount >= 5) await tryUnlock("doi_detective");

    // 速读者: 7天内添加3篇
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentCount = await prisma.paper.count({
      where: { addedById: userId, createdAt: { gte: weekAgo } },
    });
    if (recentCount >= 3) await tryUnlock("speed_reader");
  }

  // ---- PPT 上传类 ----
  if (event === "ppt_uploaded") {
    await tryUnlock("first_ppt");

    // 全流程达人: 有添加论文 + 有汇报 + 有PPT
    const hasPaper = (await prisma.paper.count({ where: { addedById: userId } })) > 0;
    const hasPres = (await prisma.presentation.count({ where: { presenterId: userId } })) > 0;
    const hasPpt = (await prisma.presentation.count({
      where: { presenterId: userId, pptPath: { not: null } },
    })) > 0;
    if (hasPaper && hasPres && hasPpt) {
      await tryUnlock("full_stack");
    }
  }

  // ---- 汇报类 ----
  if (event === "presentation_completed" || event === "paper_added") {
    // 元老: 20次汇报
    const presCount = await prisma.presentation.count({ where: { presenterId: userId } });
    if (presCount >= 20) await tryUnlock("veteran");

    // 全能选手: 5+方向
    const presentations = await prisma.presentation.findMany({
      where: { presenterId: userId },
      include: { paper: { select: { tags: true } } },
    });
    const tagSet = new Set<string>();
    for (const p of presentations) {
      if (p.paper?.tags) {
        try {
          const tags: string[] = JSON.parse(p.paper.tags);
          tags.forEach((t) => tagSet.add(t));
        } catch { /* skip */ }
      }
    }
    if (tagSet.size >= 5) await tryUnlock("polymath");

    // 连续汇报王: 连续3次
    const sessions = await prisma.session.findMany({
      where: { status: "COMPLETED" },
      orderBy: { date: "desc" },
      take: 5,
      include: {
        presentations: { select: { presenterId: true } },
      },
    });
    let streak = 0;
    for (const s of sessions) {
      if (s.presentations.some((p) => p.presenterId === userId)) {
        streak++;
      } else {
        break;
      }
    }
    if (streak >= 3) await tryUnlock("streak_3");
  }

  return newlyUnlocked;
}

/** 获取用户所有成就 (用于个人档案) */
export async function getUserAchievements(userId: string) {
  const userAchievements = await prisma.userAchievement.findMany({
    where: { userId },
    orderBy: { unlockedAt: "asc" },
  });

  const unlockedKeys = new Set(userAchievements.map((ua) => ua.key));

  return ACHIEVEMENTS.map((def) => ({
    ...def,
    unlocked: unlockedKeys.has(def.key),
    unlockedAt: userAchievements.find((ua) => ua.key === def.key)?.unlockedAt ?? null,
  }));
}
