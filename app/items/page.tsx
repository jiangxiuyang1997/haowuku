import Link from "next/link";
import { Badge } from "@/components/Badge";
import { ItemThumb } from "@/components/ItemThumb";
import { enrichItem, listItems } from "@/lib/repository";
import { SIGNAL_LABELS, formatMoney } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default function ItemsPage() {
  const items = listItems().map(enrichItem);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">物品列表</h1>
        <Link href="/items/new" className="rounded-lg bg-emerald-600 px-4 py-2 text-sm text-white hover:bg-emerald-700">
          添加物品
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="text-slate-500">还没有物品，<Link href="/items/new" className="text-emerald-600 underline">添加第一个</Link></p>
      ) : (
        <ul className="space-y-3">
          {items.map((i) => (
            <li key={i.id}>
              <Link href={`/items/${i.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:border-emerald-300">
                <div className="flex gap-3">
                  <ItemThumb name={i.name} imagePath={i.image_path} size="sm" />
                  <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-semibold">{i.name}</h2>
                    <p className="text-xs text-slate-500">
                      {i.listings.map((l) => l.platform).join(" · ") || "未配置平台"}
                      {i.tags ? ` · ${i.tags}` : ""}
                    </p>
                  </div>
                  <Badge label={SIGNAL_LABELS[i.priceSignal].label} className={SIGNAL_LABELS[i.priceSignal].className} />
                </div>
                <p className="mt-2 text-sm text-slate-600">{i.priceSummary} · 目标 {formatMoney(i.target_buy_price)}</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}