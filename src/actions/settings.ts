"use server";

import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function getConfig(key: string) {
  await requireAuth();

  const config = await prisma.systemConfig.findUnique({
    where: { key },
  });

  return config?.value ?? null;
}

export async function setConfig(key: string, value: string) {
  await requireAdmin();

  await prisma.systemConfig.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });

  revalidatePath("/settings");
  return { success: true };
}

export async function generateShareToken() {
  await requireAdmin();

  const token = randomBytes(32).toString("hex");

  const shareToken = await prisma.shareToken.create({
    data: { token },
  });

  revalidatePath("/settings");
  return { success: true, token: shareToken.token, id: shareToken.id };
}

export async function saveAutoGenConfig(data: {
  enabled: boolean;
  day: string;
  time: string;
  advanceWeeks: string;
  papersCount: string;
  semesterStart: string;
  semesterEnd: string;
}) {
  await requireAdmin();

  const pairs: [string, string][] = [
    ["session_auto_enabled", String(data.enabled)],
    ["session_auto_day", data.day],
    ["session_auto_time", data.time],
    ["session_auto_advance_weeks", data.advanceWeeks],
    ["session_auto_papers_count", data.papersCount],
    ["semester_start", data.semesterStart],
    ["semester_end", data.semesterEnd],
  ];

  for (const [key, value] of pairs) {
    await prisma.systemConfig.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }

  revalidatePath("/admin/settings");
  return { success: true };
}

export async function triggerAutoGenerate() {
  await requireAdmin();
  const { autoGenerateSessions } = await import("@/lib/auto-generate");
  const count = await autoGenerateSessions();
  revalidatePath("/sessions");
  return { success: true, count };
}

export async function revokeShareToken(tokenId: string) {
  await requireAdmin();

  await prisma.shareToken.update({
    where: { id: tokenId },
    data: { isActive: false },
  });

  revalidatePath("/settings");
  return { success: true };
}
