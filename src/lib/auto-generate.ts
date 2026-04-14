import { prisma } from "@/lib/prisma";
import { getWeekNumber } from "@/lib/utils";

interface AutoGenConfig {
  enabled: boolean;
  day: number;
  time: string;
  advanceWeeks: number;
  papersCount: number;
  semesterStart: string;
  semesterEnd: string;
}

export async function getAutoGenConfig(): Promise<AutoGenConfig> {
  const configs = await prisma.systemConfig.findMany({
    where: {
      key: {
        in: [
          "session_auto_enabled",
          "session_auto_day",
          "session_auto_time",
          "session_auto_advance_weeks",
          "session_auto_papers_count",
          "semester_start",
          "semester_end",
        ],
      },
    },
  });

  const map = new Map(configs.map((c) => [c.key, c.value]));

  return {
    enabled: map.get("session_auto_enabled") === "true",
    day: parseInt(map.get("session_auto_day") ?? "3", 10),
    time: map.get("session_auto_time") ?? "14:00",
    advanceWeeks: parseInt(map.get("session_auto_advance_weeks") ?? "4", 10),
    papersCount: parseInt(map.get("session_auto_papers_count") ?? "2", 10),
    semesterStart: map.get("semester_start") ?? "",
    semesterEnd: map.get("semester_end") ?? "",
  };
}

function getWeekdayDates(
  start: Date,
  end: Date,
  targetDay: number,
): Date[] {
  const dates: Date[] = [];
  const current = new Date(start);

  while (current.getDay() !== targetDay) {
    current.setDate(current.getDate() + 1);
  }

  while (current <= end) {
    dates.push(new Date(current));
    current.setDate(current.getDate() + 7);
  }

  return dates;
}

async function getNextPresenterForAutoGen(): Promise<string | null> {
  const activeMembers = await prisma.rotationOrder.findMany({
    where: { isActive: true, user: { status: "ACTIVE" } },
    orderBy: { order: "asc" },
    select: { userId: true },
  });

  if (activeMembers.length === 0) return null;

  const lastPresentation = await prisma.presentation.findFirst({
    orderBy: { session: { date: "desc" } },
    select: { presenterId: true },
  });

  if (!lastPresentation) {
    return activeMembers[0].userId;
  }

  const lastIdx = activeMembers.findIndex(
    (m) => m.userId === lastPresentation.presenterId,
  );

  if (lastIdx === -1) {
    return activeMembers[0].userId;
  }

  const nextIdx = (lastIdx + 1) % activeMembers.length;
  return activeMembers[nextIdx].userId;
}

export async function autoGenerateSessions(): Promise<number> {
  const config = await getAutoGenConfig();
  if (!config.enabled || !config.semesterStart || !config.semesterEnd) {
    return 0;
  }

  const semesterStart = new Date(config.semesterStart);
  const semesterEnd = new Date(config.semesterEnd);
  const now = new Date();

  const windowEnd = new Date(now);
  windowEnd.setDate(windowEnd.getDate() + config.advanceWeeks * 7);

  const effectiveEnd = windowEnd < semesterEnd ? windowEnd : semesterEnd;
  const effectiveStart = now > semesterStart ? now : semesterStart;

  if (effectiveStart >= effectiveEnd) return 0;

  const targetDates = getWeekdayDates(effectiveStart, effectiveEnd, config.day);
  if (targetDates.length === 0) return 0;

  const existingSessions = await prisma.session.findMany({
    where: {
      date: { gte: effectiveStart, lte: effectiveEnd },
    },
    select: { date: true },
  });

  const existingDateSet = new Set(
    existingSessions.map((s) => s.date.toISOString().split("T")[0]),
  );

  let created = 0;

  for (const date of targetDates) {
    const dateStr = date.toISOString().split("T")[0];
    if (existingDateSet.has(dateStr)) continue;

    const presenterId = await getNextPresenterForAutoGen();
    if (!presenterId) break;

    const weekNumber = getWeekNumber(date);

    await prisma.session.create({
      data: {
        date,
        weekNumber,
        status: "SCHEDULED",
        presentations: {
          create: Array.from({ length: config.papersCount }, (_, i) => ({
            presenterId,
            order: i + 1,
          })),
        },
      },
    });

    created++;
  }

  return created;
}
