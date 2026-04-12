"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { revalidatePath } from "next/cache";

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
