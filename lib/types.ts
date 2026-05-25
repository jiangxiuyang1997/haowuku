export type Platform = "淘宝" | "京东" | "拼多多" | "唯品会" | "其他";

export interface Item {
  id: number;
  name: string;
  image_path: string | null;
  tags: string | null;
  target_buy_price: number | null;
  status: string;
  check_interval_days: number;
  created_at: string;
  updated_at: string;
}

export interface ItemListing {
  id: number;
  item_id: number;
  platform: Platform;
  url: string | null;
  sku_note: string | null;
}

export type ListingInput = {
  platform: Platform;
  url?: string | null;
  sku_note?: string | null;
};

export interface PriceRecord {
  id: number;
  listing_id: number;
  price: number;
  is_after_coupon: number;
  note: string | null;
  recorded_at: string;
}

export interface PriceStats {
  current: number | null;
  min: number | null;
  max: number | null;
  avg30: number | null;
  recordCount: number;
}

export type PriceSignal = "buy" | "low" | "high" | "neutral";

export interface ListingWithStats extends ItemListing {
  priceStats: PriceStats;
  priceSignal: PriceSignal;
  daysSinceLastPrice: number | null;
}

export interface ItemWithStats extends Item {
  listings: ListingWithStats[];
  priceSignal: PriceSignal;
  daysSinceLastPrice: number | null;
  priceSummary: string;
  signalDetail: string | null;
}