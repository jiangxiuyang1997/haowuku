import { NextResponse } from "next/server";
import fs from "fs";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  deleteItemImageFile,
  diskPathFromPublic,
  ensureUploadDir,
  extFromMime,
  publicImagePath,
  removeItemImageFiles,
} from "@/lib/images";
import { getItem, setItemImagePath } from "@/lib/repository";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Ctx) {
  const { id } = await params;
  const itemId = Number(id);
  const item = getItem(itemId);
  if (!item) return NextResponse.json({ error: "未找到" }, { status: 404 });

  const form = await request.formData();
  const file = form.get("file");
  if (!file || !(file instanceof Blob)) {
    return NextResponse.json({ error: "请选择图片文件" }, { status: 400 });
  }

  const mime = file.type || "image/jpeg";
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return NextResponse.json({ error: "仅支持 JPG、PNG、WebP" }, { status: 400 });
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "图片不能超过 2MB" }, { status: 400 });
  }

  ensureUploadDir();
  if (item.image_path) deleteItemImageFile(item.image_path);
  removeItemImageFiles(itemId);

  const ext = extFromMime(mime);
  const publicPath = publicImagePath(itemId, ext);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(diskPathFromPublic(publicPath), buffer);
  setItemImagePath(itemId, publicPath);

  return NextResponse.json({ image_path: publicPath });
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  const itemId = Number(id);
  const item = getItem(itemId);
  if (!item) return NextResponse.json({ error: "未找到" }, { status: 404 });
  if (item.image_path) deleteItemImageFile(item.image_path);
  removeItemImageFiles(itemId);
  setItemImagePath(itemId, null);
  return NextResponse.json({ ok: true });
}