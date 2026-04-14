export const dynamic = "force-dynamic";

import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { downloadPaperPdf } from "@/lib/paper-download";
import { UPLOAD_DIR } from "@/lib/upload";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { v4 as uuidv4 } from "uuid";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session.isLoggedIn) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { doi, arxivId } = await request.json();

    if (!doi && !arxivId) {
      return NextResponse.json(
        { error: "需要 DOI 或 arXiv ID" },
        { status: 400 }
      );
    }

    const result = await downloadPaperPdf({ doi, arxivId });

    if (!result) {
      return NextResponse.json(
        { error: "未找到可免费下载的 PDF（论文可能不是开放获取）", pdfPath: null },
        { status: 404 }
      );
    }

    // 保存到 uploads 目录
    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const filename = `${uuidv4()}.pdf`;
    const relativePath = path.join(year, month, filename);

    const dirPath = path.join(UPLOAD_DIR, year, month);
    await mkdir(dirPath, { recursive: true });
    await writeFile(path.join(UPLOAD_DIR, relativePath), result.buffer);

    return NextResponse.json({
      pdfPath: relativePath,
      source: result.source,
      size: result.buffer.length,
    });
  } catch (err) {
    console.error("Paper download failed:", err);
    return NextResponse.json(
      { error: "下载失败，请稍后重试" },
      { status: 500 }
    );
  }
}
