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

export async function revokeShareToken(tokenId: string) {
  await requireAdmin();

  await prisma.shareToken.update({
    where: { id: tokenId },
    data: { isActive: false },
  });

  revalidatePath("/settings");
  return { success: true };
}
