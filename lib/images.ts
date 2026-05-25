import fs from "fs";
import path from "path";

export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "items");
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export function extFromMime(mime: string): string {
  if (mime === "image/png") return ".png";
  if (mime === "image/webp") return ".webp";
  return ".jpg";
}

export function publicImagePath(itemId: number, ext: string) {
  return `/uploads/items/${itemId}${ext}`;
}

export function diskPathFromPublic(publicPath: string) {
  return path.join(process.cwd(), "public", publicPath.replace(/^\//, ""));
}

export function deleteItemImageFile(publicPath: string | null | undefined) {
  if (!publicPath) return;
  const disk = diskPathFromPublic(publicPath);
  if (fs.existsSync(disk)) fs.unlinkSync(disk);
}

export function removeItemImageFiles(itemId: number) {
  ensureUploadDir();
  for (const ext of [".jpg", ".jpeg", ".png", ".webp"]) {
    const disk = path.join(UPLOAD_DIR, `${itemId}${ext}`);
    if (fs.existsSync(disk)) fs.unlinkSync(disk);
  }
}