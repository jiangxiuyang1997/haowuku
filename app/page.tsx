import Link from "next/link";
import { Badge } from "@/components/Badge";
import { getDashboard, needsCheck } from "@/lib/repository";
import { SIGNAL_LABELS } from "@/lib/stats";
import type { ItemWithStats } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const d = getDashboard();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">仪表盘</h1>
        <p className="mt-1 text-sm text-slate-600">多平台记价，共用目标价判断买入时机</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard title="关注物品" value={String(d.items.length)} />
        <StatCard title="买入信号" value={String(d.buySignals.length)} />
      </div>

      <ListSection title="待查价" empty="暂无，或都已及时更新" items={d.needCheck} render={(i) => (
        <ItemRow id={i.id} name={i.name} sub={`${platformsLabel(i)} · ${checkLabel(i)}`} />
      )} />

      <ListSection title="买入信号" empty="暂无接近目标价或低位的商品" items={d.buySignals} render={(i) => (
        <ItemRow
          id={i.id}
          name={i.name}
          badge={<Badge label={SIGNAL_LABELS[i.priceSignal].label} className={SIGNAL_LABELS[i.priceSignal].className} />}
          sub={i.signalDetail ?? i.priceSummary}
        />
      )} />
    </div>
  );
}

function platformsLabel(i: ItemWithStats) {
  return i.listings.map((l) => l.platform).join(" · ") || "无平台";
}

function checkLabel(i: ItemWithStats) {
  if (needsCheck(i)) {
    const stale = i.listings.filter((l) => l.daysSinceLastPrice == null || l.daysSinceLastPrice >= i.check_interval_days);
    if (stale.some((l) => l.daysSinceLastPrice == null)) return "有平台未记价";
    return `最长 ${i.daysSinceLastPrice ?? "?"} 天未更新`;
  }
  return `周期 ${i.check_interval_days} 天`;
}

function StatCard({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function ListSection({ title, empty, items, render }: {
  title: string; empty: string; items: ItemWithStats[];
  render: (i: ItemWithStats) => React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {items.length === 0 ? <p className="text-sm text-slate-500">{empty}</p> : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {items.map((i) => <li key={i.id}>{render(i)}</li>)}
        </ul>
      )}
    </section>
  );
}

function ItemRow({ id, name, sub, badge }: { id: number; name: string; sub: string; badge?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
      <Link href={`/items/${id}`} className="flex-1">
        <p className="font-medium">{name}</p>
        <p className="text-xs text-slate-500">{sub}</p>
      </Link>
      {badge}
    </div>
  );
}