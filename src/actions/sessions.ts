"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { getNextPresenter } from "@/lib/rotation";
import { getWeekNumber } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { checkAchievements } from "@/lib/achievements";

export async function createSession(date: string) {
  await requireAdmin();

  const sessionDate = new Date(date);
  const weekNumber = getWeekNumber(sessionDate);

  const next1 = await getNextPresenter();
  if (!next1) {
    return { success: false, error: "没有可用的汇报人，请先添加成员" };
  }

  const session = await prisma.session.create({
    data: {
      date: sessionDate,
      weekNumber,
      presentations: {
        create: [
          { presenterId: next1.userId, order: 1 },
          ...(await (async () => {
            // Get the second presenter (simulate rotation after first)
            const allMembers = await prisma.rotationOrder.findMany({
              where: { isActive: true, user: { status: "ACTIVE" } },
              orderBy: { order: "asc" },
              include: { user: { select: { id: true, name: true, status: true } } },
            });
            if (allMembers.length < 2) return [];
            const idx = allMembers.findIndex((m) => m.userId === next1.userId);
            const nextIdx = (idx + 1) % allMembers.length;
            return [{ presenterId: allMembers[nextIdx].userId, order: 2 }];
          })()),
        ],
      },
    },
    include: {
      presentations: { include: { presenter: true } },
    },
  });

  revalidatePath("/sessions");
  revalidatePath("/");
  return { success: true, session };
}

export async function updatePresenter(
  presentationId: string,
  newPresenterId: string
) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
    include: { session: true },
  });

  if (!presentation) {
    return { success: false, error: "汇报记录不存在" };
  }

  if (
    presentation.presenterId !== user.id &&
    user.role !== "ADMIN"
  ) {
    return { success: false, error: "无权修改汇报人" };
  }

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { presenterId: newPresenterId },
  });

  revalidatePath("/sessions");
  revalidatePath("/");
  return { success: true };
}

export async function assignPaperToPresentation(
  presentationId: string,
  paperId: string
) {
  await requireAuth();

  await prisma.$transaction(async (tx) => {
    await tx.presentation.update({
      where: { id: presentationId },
      data: { paperId },
    });

    await tx.paper.update({
      where: { id: paperId },
      data: { poolStatus: "CLAIMED" },
    });
  });

  revalidatePath("/sessions");
  revalidatePath("/papers");
  return { success: true };
}

export async function completeSession(sessionId: string) {
  await requireAdmin();

  await prisma.$transaction(async (tx) => {
    await tx.session.update({
      where: { id: sessionId },
      data: { status: "COMPLETED" },
    });

    const presentations = await tx.presentation.findMany({
      where: { sessionId },
    });

    for (const p of presentations) {
      if (p.paperId) {
        await tx.paper.update({
          where: { id: p.paperId },
          data: { poolStatus: "PRESENTED" },
        });
      }
    }
  });

  revalidatePath("/sessions");
  revalidatePath("/papers");
  revalidatePath("/");

  // 为每位汇报者检测成就
  const presentations = await prisma.presentation.findMany({
    where: { sessionId },
    select: { presenterId: true },
  });
  const presenterIds = [...new Set(presentations.map((p) => p.presenterId))];
  for (const pid of presenterIds) {
    await checkAchievements({ userId: pid, event: "presentation_completed" });
  }

  return { success: true };
}

export async function updateSessionDate(sessionId: string, newDate: string) {
  await requireAdmin();
  const date = new Date(newDate);
  const weekNumber = getWeekNumber(date);

  await prisma.session.update({
    where: { id: sessionId },
    data: { date, weekNumber },
  });

  revalidatePath("/sessions");
  return { success: true };
}

export async function deleteSession(sessionId: string) {
  await requireAdmin();

  const presentations = await prisma.presentation.findMany({
    where: { sessionId, paperId: { not: null } },
    select: { paperId: true },
  });
  const paperIds = presentations
    .map((p) => p.paperId)
    .filter((id): id is string => id !== null);

  if (paperIds.length > 0) {
    await prisma.paper.updateMany({
      where: { id: { in: paperIds }, poolStatus: "PRESENTING" },
      data: { poolStatus: "PENDING" },
    });
  }

  await prisma.presentation.deleteMany({ where: { sessionId } });
  await prisma.session.delete({ where: { id: sessionId } });

  revalidatePath("/sessions");
  revalidatePath("/");
  return { success: true };
}

export async function uploadPpt(presentationId: string, pptPath: string) {
  const user = await requireAuth();

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { pptPath },
  });

  revalidatePath("/sessions");

  const newAchievements = await checkAchievements({
    userId: user.id,
    event: "ppt_uploaded",
  });

  return {
    success: true,
    newAchievements: newAchievements.map((a) => ({ name: a.name, icon: a.icon })),
  };
}
