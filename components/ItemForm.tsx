"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ItemImageUpload } from "@/components/ItemImageUpload";
import type { ListingInput, Platform } from "@/lib/types";

const PLATFORMS: Platform[] = ["淘宝", "京东", "拼多多", "唯品会", "其他"];

type ListingRow = { platform: Platform; url: string; sku_note: string };

function emptyListing(): ListingRow {
  return { platform: "淘宝", url: "", sku_note: "" };
}

async function syncImage(itemId: number, file: File | null, removeImage: boolean) {
  if (file) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`/api/items/${itemId}/image`, { method: "POST", body: fd });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error((err as { error?: string }).error ?? "图片上传失败");
    }
    return;
  }
  if (removeImage) {
    await fetch(`/api/items/${itemId}/image`, { method: "DELETE" });
  }
}

export function ItemForm({
  initial,
  listings: initialListings,
}: {
  initial?: Record<string, unknown>;
  listings?: ListingRow[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [form, setForm] = useState({
    name: (initial?.name as string) ?? "",
    tags: (initial?.tags as string) ?? "",
    target_buy_price: initial?.target_buy_price != null ? String(initial.target_buy_price) : "",
    check_interval_days: String(initial?.check_interval_days ?? 7),
  });
  const [listings, setListings] = useState<ListingRow[]>(
    initialListings?.length ? initialListings : [emptyListing()],
  );

  const isEdit = initial?.id != null;
  const currentImage = (initial?.image_path as string | null) ?? null;

  function updateListing(i: number, patch: Partial<ListingRow>) {
    setListings((rows) => rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  function addListing() {
    setListings((rows) => [...rows, emptyListing()]);
  }

  function removeListing(i: number) {
    setListings((rows) => (rows.length <= 1 ? rows : rows.filter((_, idx) => idx !== i)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const body = {
      name: form.name,
      tags: form.tags || null,
      target_buy_price: form.target_buy_price ? Number(form.target_buy_price) : null,
      check_interval_days: Number(form.check_interval_days) || 7,
      listings: listings.map(
        (l): ListingInput => ({
          platform: l.platform,
          url: l.url || null,
          sku_note: l.sku_note || null,
        }),
      ),
    };

    try {
      const res = await fetch(isEdit ? `/api/items/${initial.id}` : "/api/items", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error((err as { error?: string }).error ?? "保存失败");
      }
      const data = await res.json();
      const itemId = isEdit ? Number(initial.id) : Number(data.id);
      if (imageFile || removeImage) {
        await syncImage(itemId, imageFile, removeImage);
      }
      router.push(`/items/${itemId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setLoading(false);
    }
  }

  const field = (label: string, key: keyof typeof form, type = "text", rows?: number) => (
    <label className="block text-sm">
      <span className="mb-1 block text-slate-600">{label}</span>
      {rows ? (
        <textarea
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          rows={rows}
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      ) : (
        <input
          type={type}
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          value={form[key]}
          onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        />
      )}
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      {field("商品名称 *", "name")}

      <ItemImageUpload
        currentPath={currentImage}
        itemId={isEdit ? Number(initial.id) : undefined}
        onFileSelect={(file) => {
          setImageFile(file);
          if (file) setRemoveImage(false);
        }}
        markedForRemoval={removeImage}
        onMarkForRemoval={isEdit ? () => setRemoveImage(true) : undefined}
        onUploaded={() => router.refresh()}
      />

      {field("标签（逗号分隔）", "tags")}
      {field("目标买入价（全平台共用）", "target_buy_price", "number")}
      {field("查价周期（天）", "check_interval_days", "number")}

      <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-slate-800">平台链接</h3>
          <button type="button" onClick={addListing} className="text-sm text-emerald-700 hover:underline">
            + 添加平台
          </button>
        </div>
        {listings.map((l, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="rounded border px-2 py-1 text-sm"
                value={l.platform}
                onChange={(e) => updateListing(i, { platform: e.target.value as Platform })}
              >
                {PLATFORMS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              {listings.length > 1 && (
                <button type="button" onClick={() => removeListing(i)} className="text-xs text-rose-600 hover:underline">
                  移除
                </button>
              )}
            </div>
            <input
              placeholder="商品链接"
              className="w-full rounded border px-2 py-1 text-sm"
              value={l.url}
              onChange={(e) => updateListing(i, { url: e.target.value })}
            />
            <input
              placeholder="规格备注（可选）"
              className="w-full rounded border px-2 py-1 text-sm"
              value={l.sku_note}
              onChange={(e) => updateListing(i, { sku_note: e.target.value })}
            />
          </div>
        ))}
      </div>

      {error && <p className="text-sm text-rose-600">{error}</p>}

      <button
        type="submit"
        disabled={loading || !form.name}
        className="rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {loading ? "保存中…" : "保存"}
      </button>
    </form>
  );
}
