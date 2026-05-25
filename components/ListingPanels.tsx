"use client";

import { useState } from "react";
import { Badge } from "@/components/Badge";
import { PriceChart } from "@/components/PriceChart";
import { PriceForm } from "@/components/PriceForm";
import { SIGNAL_LABELS, formatMoney } from "@/lib/stats";
import type { ListingWithStats, PriceRecord } from "@/lib/types";

export type ListingPanelData = ListingWithStats & {
  prices: PriceRecord[];
  chartData: { date: string; price: number }[];
};

export function ListingPanels({ itemId, listings }: { itemId: number; listings: ListingPanelData[] }) {
  const [active, setActive] = useState(listings[0]?.id ?? 0);
  const current = listings.find((l) => l.id === active) ?? listings[0];

  if (!current) {
    return <p className="text-sm text-slate-500">请先添加至少一个平台链接。</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {listings.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => setActive(l.id)}
            className={`rounded-full px-3 py-1 text-sm ${active === l.id ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
          >
            {l.platform}
            {l.priceStats.current != null ? ` ${formatMoney(l.priceStats.current)}` : ""}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge label={SIGNAL_LABELS[current.priceSignal].label} className={SIGNAL_LABELS[current.priceSignal].className} />
        {current.url && (
          <a href={current.url} target="_blank" rel="noreferrer" className="text-sm text-emerald-700 underline">
            打开{current.platform}商品页
          </a>
        )}
      </div>
      {current.sku_note && <p className="text-xs text-slate-500">规格：{current.sku_note}</p>}

      <div className="grid gap-3 sm:grid-cols-4">
        <Mini label="当前" value={formatMoney(current.priceStats.current)} />
        <Mini label="最低" value={formatMoney(current.priceStats.min)} />
        <Mini label="最高" value={formatMoney(current.priceStats.max)} />
        <Mini label="30天均" value={formatMoney(current.priceStats.avg30)} />
      </div>

      <PriceForm itemId={itemId} listingId={current.id} />
      <PriceChart data={current.chartData} />
      {current.prices.length > 0 && (
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-slate-500">
              <th className="py-2">日期</th>
              <th>价格</th>
              <th>口径</th>
              <th>备注</th>
            </tr>
          </thead>
          <tbody>
            {current.prices.map((p) => (
              <tr key={p.id} className="border-b border-slate-100">
                <td className="py-2">{p.recorded_at.slice(0, 16)}</td>
                <td>{formatMoney(p.price)}</td>
                <td>{p.is_after_coupon ? "券后" : "标价"}</td>
                <td className="text-slate-500">{p.note ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-sm">
      <span className="text-slate-500">{label}</span>
      <p className="font-medium">{value}</p>
    </div>
  );
}