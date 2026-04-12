"use server";

import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
import { prisma } from "@/lib/prisma";

export async function loginAction(formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "邮箱和密码不能为空" };
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "邮箱或密码错误" };
  }

  const valid = await verifyPassword(password, user.password);
  if (!valid) {
    return { error: "邮箱或密码错误" };
  }

  const session = await getSession();
  session.userId = user.id;
  session.role = user.role;
  session.isLoggedIn = true;
  await session.save();

  redirect("/");
}

export async function logoutAction() {
  const session = await getSession();
  session.destroy();
  redirect("/login");
}
