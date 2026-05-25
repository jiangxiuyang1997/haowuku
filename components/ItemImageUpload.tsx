"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export function ItemImageUpload({
  currentPath,
  onFileSelect,
  markedForRemoval,
  onMarkForRemoval,
  itemId,
  onUploaded,
}: {
  currentPath?: string | null;
  onFileSelect?: (file: File | null) => void;
  markedForRemoval?: boolean;
  onMarkForRemoval?: () => void;
  /** 已有商品 ID 时，选图后可立即上传 */
  itemId?: number;
  onUploaded?: (imagePath: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(currentPath ?? null);
  const [localFile, setLocalFile] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!localFile) setPreview(markedForRemoval ? null : (currentPath ?? null));
  }, [currentPath, markedForRemoval, localFile]);

  async function uploadNow(file: File) {
    if (!itemId) return;
    setUploading(true);
    setUploadError(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch(`/api/items/${itemId}/image`, { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error((data as { error?: string }).error ?? "上传失败");
      const path = (data as { image_path?: string }).image_path ?? null;
      if (path) {
        setLocalFile(false);
        setPreview(path);
        onUploaded?.(path);
      }
    } catch (e) {
      setUploadError(e instanceof Error ? e.message : "上传失败");
    } finally {
      setUploading(false);
    }
  }

  async function handleFile(file: File | null) {
    onFileSelect?.(file);
    setFileName(file?.name ?? null);
    setUploadError(null);
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    if (!file) {
      setLocalFile(false);
      setPreview(markedForRemoval ? null : (currentPath ?? null));
      return;
    }
    setLocalFile(true);
    setPreview(URL.createObjectURL(file));
    if (itemId) await uploadNow(file);
  }

  function onInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    void handleFile(e.target.files?.[0] ?? null);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) void handleFile(file);
  }

  function clearSelection() {
    onFileSelect?.(null);
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    setLocalFile(false);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = "";
    setPreview(markedForRemoval ? null : (currentPath ?? null));
    setUploadError(null);
  }

  async function removeExisting() {
    if (itemId) {
      setUploading(true);
      await fetch(`/api/items/${itemId}/image`, { method: "DELETE" });
      setUploading(false);
      onUploaded?.("");
    }
    onMarkForRemoval?.();
    onFileSelect?.(null);
    setLocalFile(false);
    setFileName(null);
    if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
    if (inputRef.current) inputRef.current.value = "";
    setPreview(null);
  }

  const showPreview = preview && !markedForRemoval;

  return (
    <div className="space-y-2">
      <span className="block text-sm font-medium text-slate-700">商品主图</span>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onInputChange}
      />

      <div className="flex flex-wrap items-start gap-4">
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === "Enter" && inputRef.current?.click()}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={onDrop}
          className="relative flex h-32 w-32 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 transition hover:border-emerald-500 hover:bg-emerald-50"
        >
          {showPreview ? (
            <Image src={preview} alt="预览" fill className="object-cover" unoptimized={preview.startsWith("blob:")} />
          ) : (
            <>
              <span className="text-2xl text-emerald-600">+</span>
              <span className="mt-1 px-2 text-center text-xs text-emerald-800">点击上传</span>
            </>
          )}
        </div>

        <div className="flex min-w-[200px] flex-1 flex-col gap-2 text-sm">
          <button
            type="button"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
            className="w-fit rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {uploading ? "上传中…" : "选择图片上传"}
          </button>
          <p className="text-xs text-slate-500">支持 JPG、PNG、WebP，最大 2MB；可拖拽图片到左侧方框</p>
          {!itemId && (
            <p className="text-xs text-amber-700">新建商品：选图后请点击页面底部「保存」，将一并上传</p>
          )}
          {itemId && <p className="text-xs text-emerald-700">选图后将自动上传</p>}
          {fileName && <p className="text-xs text-slate-600">已选：{fileName}</p>}
          {uploadError && <p className="text-xs text-rose-600">{uploadError}</p>}
          <div className="flex flex-wrap gap-3">
            {fileName && (
              <button type="button" onClick={clearSelection} className="text-slate-600 hover:underline">
                取消选择
              </button>
            )}
            {(currentPath || showPreview) && onMarkForRemoval && (
              <button type="button" onClick={() => void removeExisting()} className="text-rose-600 hover:underline">
                删除主图
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
