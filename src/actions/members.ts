"use server";

import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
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

export async function updateMemberRole(userId: string, role: string) {
  await requireAdmin();

  await prisma.user.update({
    where: { id: userId },
    data: { role },
  });

  revalidatePath("/members");
  return { success: true };
}
