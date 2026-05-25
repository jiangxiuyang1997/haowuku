import type { Item, PriceRecord, PriceStats, PriceSignal } from "./types";

const SIGNAL_PRIORITY: Record<PriceSignal, number> = { buy: 0, low: 1, high: 2, neutral: 3 };

export function aggregateSignal(signals: PriceSignal[]): PriceSignal {
  if (signals.length === 0) return "neutral";
  return signals.sort((a, b) => SIGNAL_PRIORITY[a] - SIGNAL_PRIORITY[b])[0];
}

export function computePriceStats(records: PriceRecord[]): PriceStats {
  if (records.length === 0) return { current: null, min: null, max: null, avg30: null, recordCount: 0 };
  const sorted = [...records].sort((a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime());
  const prices = records.map((r) => r.price);
  const current = sorted[0].price;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const recent = records.filter((r) => new Date(r.recorded_at).getTime() >= cutoff);
  const avg30 = recent.length > 0 ? recent.reduce((s, r) => s + r.price, 0) / recent.length : null;
  return { current, min, max, avg30, recordCount: records.length };
}

export function computePriceSignal(item: Item, stats: PriceStats): PriceSignal {
  const { current, avg30 } = stats;
  if (current == null) return "neutral";
  if (item.target_buy_price != null && current <= item.target_buy_price) return "buy";
  if (avg30 != null && current <= avg30 * 0.9) return "low";
  return "neutral";
}

export function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / (24 * 60 * 60 * 1000));
}

export const SIGNAL_LABELS: Record<PriceSignal, { label: string; className: string }> = {
  buy: { label: "可买入", className: "bg-emerald-100 text-emerald-800" },
  low: { label: "接近低位", className: "bg-amber-100 text-amber-800" },
  high: { label: "偏高", className: "bg-rose-100 text-rose-800" },
  neutral: { label: "观望", className: "bg-slate-100 text-slate-600" },
};

export function formatMoney(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `¥${n.toFixed(2)}`;
}

export function buildPriceSummary(listings: { platform: string; priceStats: PriceStats }[]): string {
  const parts = listings.filter((l) => l.priceStats.current != null).map((l) => `${l.platform} ${formatMoney(l.priceStats.current)}`);
  return parts.length === 0 ? "暂无价格" : parts.join(" · ");
}

export function buildSignalDetail(listings: { platform: string; priceSignal: PriceSignal; priceStats: PriceStats }[]): string | null {
  const hits = listings.filter((l) => l.priceSignal === "buy" || l.priceSignal === "low");
  if (hits.length === 0) return null;
  return hits.map((l) => `${l.platform} ${formatMoney(l.priceStats.current)}（${SIGNAL_LABELS[l.priceSignal].label}）`).join(" · ");
}