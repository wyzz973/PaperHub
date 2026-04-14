"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/password";
import { revalidatePath } from "next/cache";

export async function addMember(formData: FormData) {
  await requireAdmin();

  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const role = (formData.get("role") as string) || "MEMBER";

  if (!name?.trim() || !email?.trim() || !password?.trim()) {
    return { success: false, error: "姓名、邮箱和密码不能为空" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return { success: false, error: "该邮箱已被注册" };
  }

  const hashedPassword = await hashPassword(password);

  const maxOrder = await prisma.rotationOrder.aggregate({
    _max: { order: true },
  });

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: email.trim(),
      password: hashedPassword,
      role,
      rotationOrder: {
        create: {
          order: (maxOrder._max.order ?? 0) + 1,
        },
      },
    },
  });

  revalidatePath("/members");
  revalidatePath("/schedule");
  return { success: true, user: { id: user.id, name: user.name } };
}

export async function updateMemberStatus(userId: string, status: string) {
  await requireAdmin();

  await prisma.user.update({
    where: { id: userId },
    data: { status },
  });

  if (status === "GRADUATED" || status === "ON_LEAVE") {
    await prisma.rotationOrder.updateMany({
      where: { userId },
      data: { isActive: false },
    });
  } else if (status === "ACTIVE") {
    await prisma.rotationOrder.updateMany({
      where: { userId },
      data: { isActive: true },
    });
  }

  revalidatePath("/members");
  revalidatePath("/schedule");
  return { success: true };
}

export async function updateMember(
  userId: string,
  data: {
    name?: string;
    nickname?: string;
    email?: string;
    password?: string;
    role?: string;
  },
) {
  const currentUser = await requireAuth();

  // Only admin can edit others; members can only edit themselves
  if (currentUser.role !== "ADMIN" && currentUser.id !== userId) {
    return { success: false, error: "无权编辑此成员" };
  }

  // Only admin can change role
  if (data.role && currentUser.role !== "ADMIN") {
    return { success: false, error: "只有管理员可以修改角色" };
  }

  const updateData: Record<string, unknown> = {};
  if (data.name?.trim()) updateData.name = data.name.trim();
  if (data.nickname !== undefined) updateData.nickname = data.nickname.trim() || null;
  if (data.email?.trim()) {
    // Check email uniqueness
    const existing = await prisma.user.findUnique({ where: { email: data.email.trim() } });
    if (existing && existing.id !== userId) {
      return { success: false, error: "该邮箱已被使用" };
    }
    updateData.email = data.email.trim();
  }
  if (data.password?.trim()) {
    updateData.password = await hashPassword(data.password.trim());
  }
  if (data.role) updateData.role = data.role;

  await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  revalidatePath("/admin/members");
  revalidatePath(`/members/${userId}`);
  return { success: true };
}

export async function updateMemberRole(userId: string, role: string) {
  await requireAdmin();

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });

  revalidatePath("/members");
  return { success: true };
}
