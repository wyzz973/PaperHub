"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, FileText, Download, RefreshCw, Loader2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buttonVariants } from "@/components/ui/button";
import { uploadPpt } from "@/actions/sessions";

interface PptUploadProps {
  presentationId: string;
  pptPath: string | null;
  canUpload: boolean;
  sessionCompleted: boolean;
}

export function PptUpload({
  presentationId,
  pptPath,
  canUpload,
  sessionCompleted,
}: PptUploadProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [replacing, setReplacing] = useState(false);

  async function handleFile(file: File) {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      await uploadPpt(presentationId, data.path);
      setReplacing(false);
      router.refresh();
    } catch (err) {
      console.error("PPT upload failed:", err);
    } finally {
      setUploading(false);
    }
  }

  // Already uploaded — show file info + download/replace
  if (pptPath && !replacing) {
    return (
      <div className="rounded-lg border border-green-200 bg-green-50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="size-5 text-green-600" />
            <p className="text-sm font-medium text-green-800">PPT 已上传</p>
          </div>
          <div className="flex gap-2">
            <a
              href={`/api/files/${pptPath}?action=view`}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <ExternalLink className="size-3.5" />
              预览
            </a>
            <a
              href={`/api/files/${pptPath}?action=download`}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Download className="size-3.5" />
              下载
            </a>
            {canUpload && !sessionCompleted && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setReplacing(true)}
              >
                <RefreshCw className="size-3.5" />
                替换
              </Button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Cannot upload
  if (!canUpload || sessionCompleted) {
    return (
      <div className="rounded-lg border-2 border-dashed border-muted p-4 text-center opacity-50">
        <p className="text-sm text-muted-foreground">
          {sessionCompleted ? "组会已完成" : "请先分配论文，再上传 PPT"}
        </p>
      </div>
    );
  }

  // Upload area
  return (
    <div className="relative rounded-lg border-2 border-dashed border-muted p-6 text-center hover:border-muted-foreground/50 transition-colors">
      {uploading ? (
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="size-6 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">上传中...</p>
        </div>
      ) : (
        <>
          <Upload className="mx-auto size-6 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">上传汇报 PPT</p>
          <p className="text-xs text-muted-foreground">
            支持 .ppt, .pptx，最大 50MB
          </p>
          {replacing && (
            <Button
              variant="ghost"
              size="sm"
              className="mt-2"
              onClick={() => setReplacing(false)}
            >
              取消替换
            </Button>
          )}
        </>
      )}
      <input
        type="file"
        accept=".ppt,.pptx,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation"
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
        }}
        disabled={uploading}
      />
    </div>
  );
}
