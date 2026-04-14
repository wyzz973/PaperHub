"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

export async function addToRotation(userId: string) {
  await requireAdmin();

  const maxOrder = await prisma.rotationOrder.aggregate({
    _max: { order: true },
  });

  await prisma.rotationOrder.create({
    data: {
      userId,
      order: (maxOrder._max.order ?? 0) + 1,
      isActive: true,
    },
  });

  revalidatePath("/schedule");
  return { success: true };
}

export async function removeFromRotation(rotationId: string) {
  await requireAdmin();

  await prisma.rotationOrder.delete({
    where: { id: rotationId },
  });

  revalidatePath("/schedule");
  return { success: true };
}

export async function toggleRotationActive(
  rotationId: string,
  isActive: boolean,
) {
  await requireAdmin();

  await prisma.rotationOrder.update({
    where: { id: rotationId },
    data: { isActive },
  });

  revalidatePath("/schedule");
  return { success: true };
}

export async function reorderRotation(orderedUserIds: string[]) {
  await requireAdmin();

  await prisma.$transaction(
    orderedUserIds.map((userId, index) =>
      prisma.rotationOrder.update({
        where: { userId },
        data: { order: index + 1 },
      })
    )
  );

  revalidatePath("/schedule");
  revalidatePath("/");
  return { success: true };
}
