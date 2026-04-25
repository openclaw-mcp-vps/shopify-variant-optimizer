import Queue from "bull";

import { listVariantMetrics, upsertVariantMetrics } from "@/lib/database";
import type { VariantMetric } from "@/lib/variant-analyzer";

export type VariantIngestJob = {
  shopDomain: string;
  source: "shopify_order" | "manual_sync";
  sales: Array<{
    variantId: string;
    sku: string;
    title: string;
    units: number;
    revenue: number;
  }>;
};

const redisUrl = process.env.REDIS_URL;
const variantQueue = redisUrl ? new Queue<VariantIngestJob>("variant-ingest", redisUrl) : null;

async function processVariantIngest(job: VariantIngestJob) {
  const existing = await listVariantMetrics(job.shopDomain);
  const byVariant = new Map(existing.map((item) => [item.variantId, item]));
  const now = new Date().toISOString();

  for (const sale of job.sales) {
    const current = byVariant.get(sale.variantId);

    const next: VariantMetric = {
      shopDomain: job.shopDomain,
      variantId: sale.variantId,
      sku: sale.sku || current?.sku || `SKU-${sale.variantId}`,
      title: sale.title || current?.title || `Variant ${sale.variantId}`,
      inventory: Math.max(0, (current?.inventory ?? 15) - sale.units),
      sold30d: Math.max(0, (current?.sold30d ?? 0) + sale.units),
      revenue30d: Math.max(0, (current?.revenue30d ?? 0) + sale.revenue),
      marginPct: current?.marginPct ?? 42,
      returns30d: current?.returns30d ?? 0,
      daysSinceLastSale: 0,
      updatedAt: now
    };

    byVariant.set(sale.variantId, next);
  }

  const untouched = [...byVariant.values()]
    .filter((item) => !job.sales.some((sale) => sale.variantId === item.variantId))
    .map((item) => ({
      ...item,
      daysSinceLastSale: item.daysSinceLastSale + 1,
      updatedAt: now
    }));

  for (const item of untouched) {
    byVariant.set(item.variantId, item);
  }

  await upsertVariantMetrics(job.shopDomain, [...byVariant.values()]);
}

if (variantQueue) {
  variantQueue.process(async (job) => {
    await processVariantIngest(job.data);
  });
}

export async function enqueueVariantIngest(job: VariantIngestJob) {
  if (!job.sales.length) {
    return;
  }

  if (!variantQueue) {
    await processVariantIngest(job);
    return;
  }

  await variantQueue.add(job, {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 2000
    },
    removeOnComplete: true,
    removeOnFail: 25
  });
}
