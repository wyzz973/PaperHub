import { prisma } from "@/lib/prisma";

export interface RotationMember {
  id: string;
  userId: string;
  order: number;
  isActive: boolean;
  user: {
    id: string;
    name: string;
    status: string;
  };
}

/**
 * Get the current active rotation list, sorted by order.
 * Filters to members whose rotation entry is active AND whose User status is ACTIVE.
 */
export async function getRotationList(): Promise<RotationMember[]> {
  const members = await prisma.rotationOrder.findMany({
    where: {
      isActive: true,
      user: { status: "ACTIVE" },
    },
    orderBy: { order: "asc" },
    include: {
      user: {
        select: { id: true, name: true, status: true },
      },
    },
  });
  return members as unknown as RotationMember[];
}

/**
 * Determine the next default presenter based on the rotation order
 * and the most recent session/presentation record.
 *
 * Returns null when:
 * - The rotation list is empty
 * - All members are graduated / on leave (no active members)
 */
export async function getNextPresenter(): Promise<RotationMember | null> {
  const activeMembers = await getRotationList();

  // No active members → no presenter
  if (activeMembers.length === 0) {
    return null;
  }

  // Find the most recent presentation in the most recent session
  const lastPresentation = await prisma.presentation.findFirst({
    orderBy: { session: { date: "desc" } },
    select: { presenterId: true },
  });

  // No prior presentations → return the first person in the rotation
  if (!lastPresentation) {
    return activeMembers[0];
  }

  // Find the last presenter's position in the current active list
  const lastIdx = activeMembers.findIndex(
    (m) => m.userId === lastPresentation.presenterId,
  );

  if (lastIdx === -1) {
    // Last presenter is no longer in the active rotation → start from the top
    return activeMembers[0];
  }

  // Next person in circular order
  const nextIdx = (lastIdx + 1) % activeMembers.length;
  return activeMembers[nextIdx];
}
