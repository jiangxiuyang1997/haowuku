import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "haowuku.db");

let db: Database.Database | null = null;

function migrateImagePath(database: Database.Database) {
  const cols = database.prepare("PRAGMA table_info(items)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "image_path")) {
    database.exec("ALTER TABLE items ADD COLUMN image_path TEXT");
  }
}

function ensurePriceRecordsIndex(database: Database.Database) {
  const cols = database.prepare("PRAGMA table_info(price_records)").all() as { name: string }[];
  if (cols.some((c) => c.name === "listing_id")) {
    database.exec("CREATE INDEX IF NOT EXISTS idx_price_records_listing ON price_records(listing_id)");
  }
}

function migrateListings(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS item_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER NOT NULL,
      platform TEXT NOT NULL,
      url TEXT,
      sku_note TEXT,
      FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
      UNIQUE(item_id, platform)
    );
    CREATE INDEX IF NOT EXISTS idx_listings_item ON item_listings(item_id);
  `);

  const cols = database.prepare("PRAGMA table_info(price_records)").all() as { name: string }[];
  if (!cols.some((c) => c.name === "listing_id")) {
    database.exec("ALTER TABLE price_records ADD COLUMN listing_id INTEGER");
  }
  ensurePriceRecordsIndex(database);

  database.exec("CREATE TABLE IF NOT EXISTS _migrations (key TEXT PRIMARY KEY, done INTEGER NOT NULL DEFAULT 0)");
  const row = database.prepare("SELECT done FROM _migrations WHERE key = 'listings_v1'").get() as { done: number } | undefined;
  if (row?.done) return;

  const items = database.prepare("SELECT * FROM items").all() as {
    id: number; platform?: string; url?: string | null; sku_note?: string | null;
  }[];

  for (const item of items) {
    let listingId = (database.prepare("SELECT id FROM item_listings WHERE item_id = ? LIMIT 1").get(item.id) as { id: number } | undefined)?.id;
    if (!listingId) {
      const ins = database.prepare("INSERT INTO item_listings (item_id, platform, url, sku_note) VALUES (?, ?, ?, ?)")
        .run(item.id, item.platform ?? "其他", item.url ?? null, item.sku_note ?? null);
      listingId = Number(ins.lastInsertRowid);
    }
    const hasItemId = (database.prepare("PRAGMA table_info(price_records)").all() as { name: string }[]).some((c) => c.name === "item_id");
    if (hasItemId) {
      database.prepare("UPDATE price_records SET listing_id = ? WHERE item_id = ? AND (listing_id IS NULL OR listing_id = 0)").run(listingId, item.id);
    }
  }
  database.prepare("INSERT OR REPLACE INTO _migrations (key, done) VALUES ('listings_v1', 1)").run();
}

function migrate(database: Database.Database) {
  database.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      platform TEXT,
      url TEXT,
      sku_note TEXT,
      tags TEXT,
      potential_note TEXT,
      target_buy_price REAL,
      target_sell_price REAL,
      status TEXT NOT NULL DEFAULT 'watching',
      check_interval_days INTEGER NOT NULL DEFAULT 7,
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
    CREATE TABLE IF NOT EXISTS price_records (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      item_id INTEGER,
      price REAL NOT NULL,
      is_after_coupon INTEGER NOT NULL DEFAULT 1,
      note TEXT,
      recorded_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);
  migrateListings(database);
  migrateImagePath(database);
}

function ensureSchema(database: Database.Database) {
  const hasListings = database.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='item_listings'").get();
  const priceCols = database.prepare("PRAGMA table_info(price_records)").all() as { name: string }[];
  const hasListingId = priceCols.some((c) => c.name === "listing_id");
  const itemCols = database.prepare("PRAGMA table_info(items)").all() as { name: string }[];
  const hasImagePath = itemCols.some((c) => c.name === "image_path");

  if (!hasListings || !hasListingId) migrate(database);
  else migrateListings(database);

  if (!hasImagePath) migrateImagePath(database);
}

export function getDb(): Database.Database {
  if (!db) {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.pragma("foreign_keys = ON");
    migrate(db);
  } else {
    ensureSchema(db);
  }
  return db;
}