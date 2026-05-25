import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/Badge";
import { DeleteItemButton } from "@/components/DeleteItemButton";
import { ItemForm } from "@/components/ItemForm";
import { ItemThumb } from "@/components/ItemThumb";
import { ListingPanels, type ListingPanelData } from "@/components/ListingPanels";
import { enrichItem, getItem, listPricesByListing } from "@/lib/repository";
import { SIGNAL_LABELS, formatMoney } from "@/lib/stats";

export const dynamic = "force-dynamic";

export default async function ItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = getItem(Number(id));
  if (!raw) notFound();
  const item = enrichItem(raw);

  const listingPanels: ListingPanelData[] = item.listings.map((l) => {
    const prices = listPricesByListing(l.id);
    return {
      ...l,
      prices,
      chartData: prices.map((p) => ({ date: p.recorded_at.slice(0, 10), price: p.price })),
    };
  });

  const formListings = item.listings.map((l) => ({
    platform: l.platform,
    url: l.url ?? "",
    sku_note: l.sku_note ?? "",
  }));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-4">
        <ItemThumb name={item.name} imagePath={item.image_path} size="lg" />
        <div className="min-w-0 flex-1">
          <Link href="/items" className="text-sm text-slate-500 hover:underline">← 返回列表</Link>
          <h1 className="mt-2 text-2xl font-bold">{item.name}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {item.listings.map((l) => l.platform).join(" · ") || "未配置平台"}
            {item.tags ? ` · ${item.tags}` : ""}
          </p>
          <div className="mt-2">
            <Badge label={SIGNAL_LABELS[item.priceSignal].label} className={SIGNAL_LABELS[item.priceSignal].className} />
          </div>
        </div>
      </div>

      <div className="max-w-xs">
        <MiniStat label="目标买入价（共用）" value={formatMoney(item.target_buy_price)} />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">分平台记价</h2>
        <ListingPanels itemId={item.id} listings={listingPanels} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <h2 className="mb-3 font-semibold">编辑物品</h2>
        <ItemForm initial={{ ...item, id: item.id, image_path: item.image_path }} listings={formListings} />
        <div className="mt-4">
          <DeleteItemButton id={item.id} />
        </div>
      </section>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}