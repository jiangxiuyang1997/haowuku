"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function PriceForm({ itemId, listingId }: { itemId: number; listingId: number }) {
  const router = useRouter();
  const [price, setPrice] = useState("");
  const [note, setNote] = useState("");
  const [coupon, setCoupon] = useState(true);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    await fetch(`/api/items/${itemId}/prices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listing_id: listingId, price: Number(price), is_after_coupon: coupon, note: note || null }),
    });
    setLoading(false);
    setPrice("");
    setNote("");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <label className="text-sm">
        <span className="mb-1 block text-slate-600">当前价（元）</span>
        <input type="number" step="0.01" required className="w-28 rounded border px-2 py-1" value={price} onChange={(e) => setPrice(e.target.value)} />
      </label>
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={coupon} onChange={(e) => setCoupon(e.target.checked)} />
        券后到手价
      </label>
      <label className="flex-1 text-sm min-w-[120px]">
        <span className="mb-1 block text-slate-600">备注</span>
        <input className="w-full rounded border px-2 py-1" value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <button type="submit" disabled={loading} className="rounded bg-emerald-600 px-3 py-1.5 text-sm text-white hover:bg-emerald-700">
        记价
      </button>
    </form>
  );
}