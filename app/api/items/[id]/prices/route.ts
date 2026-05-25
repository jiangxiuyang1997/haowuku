import { NextResponse } from "next/server";
import { addPrice, getListing, listPricesByListing } from "@/lib/repository";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Ctx) {
  await params;
  const body = await request.json();
  const listingId = Number(body.listing_id);
  if (!getListing(listingId)) {
    return NextResponse.json({ error: "平台链接未找到" }, { status: 404 });
  }
  addPrice(listingId, Number(body.price), body.is_after_coupon !== false, body.note ?? null, body.recorded_at);
  return NextResponse.json(listPricesByListing(listingId), { status: 201 });
}