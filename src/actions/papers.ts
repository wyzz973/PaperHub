"use server";

import { prisma } from "@/lib/prisma";
import { requireAuth, requireAdmin } from "@/lib/auth";
import { checkDuplicate } from "@/lib/dedup";
import { revalidatePath } from "next/cache";

export async function addPaper(data: {
  title: string;
  authors?: string;
  doi?: string;
  arxivId?: string;
  venue?: string;
  year?: number;
  abstract?: string;
  tags?: string[];
  pdfPath?: string;
  forceAdd?: boolean;
}) {
  const user = await requireAuth();

  if (!data.title.trim()) {
    return { success: false, error: "论文标题不能为空" };
  }

  if (!data.forceAdd) {
    const dedupResult = await checkDuplicate(data.title, data.doi);
    if (dedupResult.isDuplicate) {
      return {
        success: false,
        error: `论文疑似重复（${dedupResult.confidence === "exact" ? "完全匹配" : "高度相似"}）：${dedupResult.matchedPaper?.title}`,
        confidence: dedupResult.confidence,
        matchedPaper: dedupResult.matchedPaper,
      };
    }
  }

  const paper = await prisma.paper.create({
    data: {
      title: data.title.trim(),
      authors: data.authors ?? "",
      doi: data.doi || null,
      arxivId: data.arxivId || null,
      venue: data.venue || null,
      year: data.year || null,
      abstract: data.abstract || null,
      tags: JSON.stringify(data.tags ?? []),
      pdfPath: data.pdfPath || null,
      addedById: user.id,
    },
  });

  revalidatePath("/papers");
  revalidatePath("/");
  return { success: true, paper };
}

export async function updatePaperStatus(paperId: string, status: string) {
  const user = await requireAuth();

  if (status === "RECOMMENDED" && user.role !== "ADMIN") {
    return { success: false, error: "只有管理员可以推荐论文" };
  }

  await prisma.paper.update({
    where: { id: paperId },
    data: { poolStatus: status },
  });

  revalidatePath("/papers");
  revalidatePath("/");
  return { success: true };
}

export async function checkPaperDuplicate(title: string, doi?: string) {
  await requireAuth();
  return checkDuplicate(title, doi);
}

export async function updatePaperNote(presentationId: string, note: string) {
  const user = await requireAuth();

  const presentation = await prisma.presentation.findUnique({
    where: { id: presentationId },
  });

  if (!presentation) {
    return { success: false, error: "汇报记录不存在" };
  }

  if (presentation.presenterId !== user.id && user.role !== "ADMIN") {
    return { success: false, error: "只能修改自己的笔记" };
  }

  await prisma.presentation.update({
    where: { id: presentationId },
    data: { note },
  });

  revalidatePath("/sessions");
  return { success: true };
}
