import { NextResponse } from "next/server";
import { createItem, enrichItem, listItems } from "@/lib/repository";

export async function GET() {
  return NextResponse.json(listItems().map(enrichItem));
}

export async function POST(request: Request) {
  const body = await request.json();
  const listings = Array.isArray(body.listings) ? body.listings : [{ platform: body.platform ?? "淘宝", url: body.url, sku_note: body.sku_note }];
  if (listings.length === 0) {
    return NextResponse.json({ error: "至少添加一个平台" }, { status: 400 });
  }
  const item = createItem(
    {
      name: body.name,
      tags: body.tags ?? null,
      target_buy_price: body.target_buy_price ?? null,
      check_interval_days: body.check_interval_days ?? 7,
    },
    listings,
  );
  return NextResponse.json(enrichItem(item), { status: 201 });
}