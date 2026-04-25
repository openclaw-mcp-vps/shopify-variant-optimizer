import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { Pool } from "pg";

import type { VariantMetric } from "@/lib/variant-analyzer";

type PurchaseRecord = {
  email: string;
  provider: "stripe" | "lemonsqueezy";
  externalId: string;
  amountCents: number;
  currency: string;
  status: "paid" | "refunded";
  metadata?: Record<string, unknown>;
  purchasedAt?: string;
};

type ShopInstall = {
  shopDomain: string;
  accessToken: string;
  installedAt: string;
};

type LocalDb = {
  purchases: PurchaseRecord[];
  shops: ShopInstall[];
  variants: VariantMetric[];
};

const dataFile = path.join(process.cwd(), ".data", "local-db.json");
const pool = process.env.DATABASE_URL
  ? new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes("localhost") ? false : { rejectUnauthorized: false }
    })
  : null;

let schemaReady: Promise<void> | null = null;

async function ensureSchema() {
  if (!pool) {
    await mkdir(path.dirname(dataFile), { recursive: true });
    try {
      await readFile(dataFile, "utf8");
    } catch {
      const initialData: LocalDb = { purchases: [], shops: [], variants: [] };
      await writeFile(dataFile, JSON.stringify(initialData, null, 2), "utf8");
    }
    return;
  }

  await pool.query(`
    CREATE TABLE IF NOT EXISTS purchases (
      email TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      external_id TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL,
      status TEXT NOT NULL,
      metadata JSONB,
      purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS shop_installs (
      shop_domain TEXT PRIMARY KEY,
      access_token TEXT NOT NULL,
      installed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS variant_metrics (
      id TEXT PRIMARY KEY,
      shop_domain TEXT NOT NULL,
      variant_id TEXT NOT NULL,
      sku TEXT NOT NULL,
      title TEXT NOT NULL,
      inventory INTEGER NOT NULL,
      sold_30d INTEGER NOT NULL,
      revenue_30d NUMERIC NOT NULL,
      margin_pct NUMERIC NOT NULL,
      returns_30d INTEGER NOT NULL,
      days_since_last_sale INTEGER NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_variant_metrics_shop_domain ON variant_metrics(shop_domain);
  `);
}

async function init() {
  if (!schemaReady) {
    schemaReady = ensureSchema();
  }
  await schemaReady;
}

async function readLocalDb(): Promise<LocalDb> {
  await init();
  const raw = await readFile(dataFile, "utf8");
  return JSON.parse(raw) as LocalDb;
}

async function writeLocalDb(db: LocalDb) {
  await writeFile(dataFile, JSON.stringify(db, null, 2), "utf8");
}

export async function savePurchase(record: PurchaseRecord) {
  await init();

  if (!pool) {
    const db = await readLocalDb();
    const existingIndex = db.purchases.findIndex((item) => item.email.toLowerCase() === record.email.toLowerCase());
    const normalizedRecord = {
      ...record,
      purchasedAt: record.purchasedAt ?? new Date().toISOString(),
      email: record.email.toLowerCase()
    };

    if (existingIndex >= 0) {
      db.purchases[existingIndex] = normalizedRecord;
    } else {
      db.purchases.push(normalizedRecord);
    }

    await writeLocalDb(db);
    return;
  }

  await pool.query(
    `
      INSERT INTO purchases (email, provider, external_id, amount_cents, currency, status, metadata, purchased_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, COALESCE($8::timestamptz, NOW()))
      ON CONFLICT (email)
      DO UPDATE SET
        provider = EXCLUDED.provider,
        external_id = EXCLUDED.external_id,
        amount_cents = EXCLUDED.amount_cents,
        currency = EXCLUDED.currency,
        status = EXCLUDED.status,
        metadata = EXCLUDED.metadata,
        purchased_at = EXCLUDED.purchased_at
    `,
    [
      record.email.toLowerCase(),
      record.provider,
      record.externalId,
      record.amountCents,
      record.currency,
      record.status,
      JSON.stringify(record.metadata ?? {}),
      record.purchasedAt ?? null
    ]
  );
}

export async function hasPaidPurchase(email: string): Promise<boolean> {
  await init();
  const normalizedEmail = email.toLowerCase();

  if (!pool) {
    const db = await readLocalDb();
    return db.purchases.some((purchase) => purchase.email.toLowerCase() === normalizedEmail && purchase.status === "paid");
  }

  const result = await pool.query(
    `SELECT 1 FROM purchases WHERE email = $1 AND status = 'paid' LIMIT 1`,
    [normalizedEmail]
  );

  return (result.rowCount ?? 0) > 0;
}

export async function upsertShopInstall(shopDomain: string, accessToken: string) {
  await init();

  if (!pool) {
    const db = await readLocalDb();
    const existingIndex = db.shops.findIndex((shop) => shop.shopDomain === shopDomain);
    const payload: ShopInstall = {
      shopDomain,
      accessToken,
      installedAt: new Date().toISOString()
    };

    if (existingIndex >= 0) {
      db.shops[existingIndex] = payload;
    } else {
      db.shops.push(payload);
    }

    await writeLocalDb(db);
    return;
  }

  await pool.query(
    `
      INSERT INTO shop_installs (shop_domain, access_token, installed_at)
      VALUES ($1, $2, NOW())
      ON CONFLICT (shop_domain)
      DO UPDATE SET access_token = EXCLUDED.access_token, installed_at = NOW()
    `,
    [shopDomain, accessToken]
  );
}

export async function getShopInstall(shopDomain: string): Promise<ShopInstall | null> {
  await init();

  if (!pool) {
    const db = await readLocalDb();
    return db.shops.find((shop) => shop.shopDomain === shopDomain) ?? null;
  }

  const result = await pool.query(
    `
      SELECT shop_domain, access_token, installed_at
      FROM shop_installs
      WHERE shop_domain = $1
      LIMIT 1
    `,
    [shopDomain]
  );

  if (!result.rows[0]) {
    return null;
  }

  return {
    shopDomain: result.rows[0].shop_domain,
    accessToken: result.rows[0].access_token,
    installedAt: new Date(result.rows[0].installed_at).toISOString()
  };
}

export async function listVariantMetrics(shopDomain: string): Promise<VariantMetric[]> {
  await init();

  if (!pool) {
    const db = await readLocalDb();
    return db.variants.filter((item) => item.shopDomain === shopDomain);
  }

  const result = await pool.query(
    `
      SELECT
        shop_domain,
        variant_id,
        sku,
        title,
        inventory,
        sold_30d,
        revenue_30d,
        margin_pct,
        returns_30d,
        days_since_last_sale,
        updated_at
      FROM variant_metrics
      WHERE shop_domain = $1
      ORDER BY revenue_30d DESC
    `,
    [shopDomain]
  );

  return result.rows.map((row) => ({
    shopDomain: row.shop_domain,
    variantId: row.variant_id,
    sku: row.sku,
    title: row.title,
    inventory: Number(row.inventory),
    sold30d: Number(row.sold_30d),
    revenue30d: Number(row.revenue_30d),
    marginPct: Number(row.margin_pct),
    returns30d: Number(row.returns_30d),
    daysSinceLastSale: Number(row.days_since_last_sale),
    updatedAt: new Date(row.updated_at).toISOString()
  }));
}

export async function upsertVariantMetrics(shopDomain: string, metrics: VariantMetric[]) {
  await init();

  if (!metrics.length) {
    return;
  }

  if (!pool) {
    const db = await readLocalDb();

    for (const metric of metrics) {
      const idx = db.variants.findIndex(
        (item) => item.shopDomain === shopDomain && item.variantId === metric.variantId
      );

      if (idx >= 0) {
        db.variants[idx] = metric;
      } else {
        db.variants.push(metric);
      }
    }

    await writeLocalDb(db);
    return;
  }

  for (const metric of metrics) {
    const id = `${shopDomain}:${metric.variantId}`;

    await pool.query(
      `
        INSERT INTO variant_metrics (
          id, shop_domain, variant_id, sku, title, inventory, sold_30d,
          revenue_30d, margin_pct, returns_30d, days_since_last_sale, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW())
        ON CONFLICT (id)
        DO UPDATE SET
          sku = EXCLUDED.sku,
          title = EXCLUDED.title,
          inventory = EXCLUDED.inventory,
          sold_30d = EXCLUDED.sold_30d,
          revenue_30d = EXCLUDED.revenue_30d,
          margin_pct = EXCLUDED.margin_pct,
          returns_30d = EXCLUDED.returns_30d,
          days_since_last_sale = EXCLUDED.days_since_last_sale,
          updated_at = NOW()
      `,
      [
        id,
        shopDomain,
        metric.variantId,
        metric.sku,
        metric.title,
        metric.inventory,
        metric.sold30d,
        metric.revenue30d,
        metric.marginPct,
        metric.returns30d,
        metric.daysSinceLastSale
      ]
    );
  }
}
