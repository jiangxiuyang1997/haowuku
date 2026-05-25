import { getDb } from "./db";
import { deleteItemImageFile, removeItemImageFiles } from "./images";
import type { Item, ItemListing, ItemWithStats, ListingInput, ListingWithStats, PriceRecord } from "./types";
import {
  aggregateSignal,
  buildPriceSummary,
  buildSignalDetail,
  computePriceSignal,
  computePriceStats,
  daysSince,
} from "./stats";

type ItemRow = Item & { platform?: string; url?: string | null; sku_note?: string | null };

function pickItem(row: ItemRow): Item {
  return {
    id: row.id,
    name: row.name,
    image_path: row.image_path ?? null,
    tags: row.tags,
    target_buy_price: row.target_buy_price,
    status: row.status,
    check_interval_days: row.check_interval_days,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function listItems(): Item[] {
  return (getDb().prepare("SELECT * FROM items ORDER BY updated_at DESC").all() as ItemRow[]).map(pickItem);
}

export function getItem(id: number): Item | undefined {
  const row = getDb().prepare("SELECT * FROM items WHERE id = ?").get(id) as ItemRow | undefined;
  return row ? pickItem(row) : undefined;
}

export function listListings(itemId: number): ItemListing[] {
  return getDb().prepare("SELECT * FROM item_listings WHERE item_id = ? ORDER BY platform").all(itemId) as ItemListing[];
}

export function listPricesByListing(listingId: number): PriceRecord[] {
  return getDb()
    .prepare("SELECT id, listing_id, price, is_after_coupon, note, recorded_at FROM price_records WHERE listing_id = ? ORDER BY recorded_at DESC")
    .all(listingId) as PriceRecord[];
}

function enrichListing(item: Item, listing: ItemListing): ListingWithStats {
  const prices = listPricesByListing(listing.id);
  const priceStats = computePriceStats(prices);
  const last = prices[0];
  return {
    ...listing,
    priceStats,
    priceSignal: computePriceSignal(item, priceStats),
    daysSinceLastPrice: last ? daysSince(last.recorded_at) : null,
  };
}

export function enrichItem(item: Item): ItemWithStats {
  const listings = listListings(item.id).map((l) => enrichListing(item, l));
  const signals = listings.map((l) => l.priceSignal);
  const daysList = listings.map((l) => l.daysSinceLastPrice);
  const daysSinceLastPrice =
    daysList.length === 0 || daysList.every((d) => d == null)
      ? null
      : Math.max(...daysList.map((d) => (d == null ? 9999 : d)));

  return {
    ...item,
    listings,
    priceSignal: aggregateSignal(signals),
    daysSinceLastPrice: daysSinceLastPrice === 9999 ? null : daysSinceLastPrice,
    priceSummary: buildPriceSummary(listings),
    signalDetail: buildSignalDetail(listings),
  };
}

export function createItem(
  data: {
    name: string;
    tags: string | null;
    target_buy_price: number | null;
    check_interval_days: number;
  },
  listings: ListingInput[],
) {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO items (name, tags, target_buy_price, status, check_interval_days)
       VALUES (@name, @tags, @target_buy_price, 'watching', @check_interval_days)`,
    )
    .run(data);
  const itemId = Number(result.lastInsertRowid);
  replaceListings(itemId, listings);
  return getItem(itemId)!;
}

export function replaceListings(itemId: number, listings: ListingInput[]) {
  const db = getDb();
  const unique = listings.filter((l, i, arr) => arr.findIndex((x) => x.platform === l.platform) === i);
  const existing = db.prepare("SELECT * FROM item_listings WHERE item_id = ?").all(itemId) as ItemListing[];
  const incoming = new Set(unique.map((l) => l.platform));

  for (const old of existing) {
    if (!incoming.has(old.platform)) {
      db.prepare("DELETE FROM price_records WHERE listing_id = ?").run(old.id);
      db.prepare("DELETE FROM item_listings WHERE id = ?").run(old.id);
    }
  }

  for (const l of unique) {
    const row = existing.find((e) => e.platform === l.platform);
    if (row) {
      db.prepare("UPDATE item_listings SET url = ?, sku_note = ? WHERE id = ?").run(l.url ?? null, l.sku_note ?? null, row.id);
    } else {
      db.prepare("INSERT INTO item_listings (item_id, platform, url, sku_note) VALUES (?, ?, ?, ?)")
        .run(itemId, l.platform, l.url ?? null, l.sku_note ?? null);
    }
  }
  db.prepare("UPDATE items SET updated_at=datetime('now','localtime') WHERE id=?").run(itemId);
}

export function updateItem(
  id: number,
  data: Partial<{
    name: string;
    tags: string | null;
    target_buy_price: number | null;
    check_interval_days: number;
  }>,
  listings?: ListingInput[],
) {
  const existing = getItem(id);
  if (!existing) return undefined;
  const merged = { ...existing, ...data, id };
  getDb()
    .prepare(
      `UPDATE items SET name=@name, tags=@tags, target_buy_price=@target_buy_price,
       check_interval_days=@check_interval_days, updated_at=datetime('now','localtime') WHERE id=@id`,
    )
    .run(merged);
  if (listings) replaceListings(id, listings);
  return getItem(id);
}

export function setItemImagePath(itemId: number, imagePath: string | null) {
  getDb().prepare("UPDATE items SET image_path = ?, updated_at=datetime('now','localtime') WHERE id = ?").run(imagePath, itemId);
}

export function deleteItem(id: number) {
  const item = getItem(id);
  if (item?.image_path) deleteItemImageFile(item.image_path);
  removeItemImageFiles(id);
  getDb().prepare("DELETE FROM items WHERE id = ?").run(id);
}

export function getListing(listingId: number): ItemListing | undefined {
  return getDb().prepare("SELECT * FROM item_listings WHERE id = ?").get(listingId) as ItemListing | undefined;
}

export function addPrice(listingId: number, price: number, isAfterCoupon: boolean, note: string | null, recordedAt?: string) {
  const listing = getListing(listingId);
  if (!listing) return;
  const db = getDb();
  if (recordedAt) {
    db.prepare("INSERT INTO price_records (listing_id, price, is_after_coupon, note, recorded_at) VALUES (?, ?, ?, ?, ?)")
      .run(listingId, price, isAfterCoupon ? 1 : 0, note, recordedAt);
  } else {
    db.prepare("INSERT INTO price_records (listing_id, price, is_after_coupon, note) VALUES (?, ?, ?, ?)")
      .run(listingId, price, isAfterCoupon ? 1 : 0, note);
  }
  db.prepare("UPDATE items SET updated_at=datetime('now','localtime') WHERE id=?").run(listing.item_id);
}

export function getItemDetail(id: number) {
  const item = getItem(id);
  if (!item) return undefined;
  return { item: enrichItem(item), listings: listListings(id) };
}

export function needsCheck(item: ItemWithStats): boolean {
  if (item.listings.length === 0) return true;
  return item.listings.some(
    (l) => l.daysSinceLastPrice == null || l.daysSinceLastPrice >= item.check_interval_days,
  );
}

export function getDashboard() {
  const items = listItems().map(enrichItem);
  return {
    needCheck: items.filter(needsCheck),
    buySignals: items.filter((i) => i.priceSignal === "buy" || i.priceSignal === "low"),
    items,
  };
}