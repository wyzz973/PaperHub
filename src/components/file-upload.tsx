"use client";

import { useRef, useState, type DragEvent } from "react";
import { Upload, FileText, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FileUploadProps {
  accept?: string;
  onFileSelected: (file: File) => void;
  onClear: () => void;
  selectedFile?: File | null;
  uploading?: boolean;
}

export function FileUpload({
  accept,
  onFileSelected,
  onClear,
  selectedFile,
  uploading,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onFileSelected(file);
  }

  function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  if (selectedFile) {
    return (
      <div className="flex items-center gap-3 rounded-lg border border-border-gray bg-light-gray p-3">
        <FileText className="size-5 text-mid-gray shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-charcoal">
            {selectedFile.name}
          </p>
          <p className="text-xs text-mid-gray">
            {formatSize(selectedFile.size)}
          </p>
        </div>
        {uploading ? (
          <Loader2 className="size-4 animate-spin text-mid-gray" />
        ) : (
          <Button variant="ghost" size="icon-xs" onClick={onClear}>
            <X className="size-3.5" />
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`relative flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed p-6 transition-colors ${
        dragOver
          ? "border-link-blue bg-link-blue/5"
          : "border-border-gray hover:border-mid-gray"
      }`}
    >
      <Upload className="size-6 text-mid-gray" />
      <p className="text-sm text-mid-gray">
        拖拽文件到此处，或点击选择文件
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={accept ? `${accept},.pdf` : undefined}
        onChange={handleChange}
        className="absolute inset-0 cursor-pointer opacity-0"
      />
    </div>
  );
}
