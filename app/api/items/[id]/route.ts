import { NextResponse } from "next/server";
import { deleteItem, enrichItem, getItemDetail, updateItem } from "@/lib/repository";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_: Request, { params }: Ctx) {
  const { id } = await params;
  const detail = getItemDetail(Number(id));
  if (!detail) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(detail);
}

export async function PUT(request: Request, { params }: Ctx) {
  const { id } = await params;
  const body = await request.json();
  const item = updateItem(
    Number(id),
    {
      name: body.name,
      tags: body.tags,
      target_buy_price: body.target_buy_price,
      check_interval_days: body.check_interval_days,
    },
    body.listings,
  );
  if (!item) return NextResponse.json({ error: "未找到" }, { status: 404 });
  return NextResponse.json(enrichItem(item));
}

export async function DELETE(_: Request, { params }: Ctx) {
  const { id } = await params;
  deleteItem(Number(id));
  return NextResponse.json({ ok: true });
}