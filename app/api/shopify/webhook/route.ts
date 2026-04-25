import { NextResponse } from "next/server";
import { z } from "zod";

import { listVariantMetrics, upsertVariantMetrics } from "@/lib/database";
import { enqueueVariantIngest } from "@/lib/jobs";
import { extractVariantSalesFromOrder, verifyShopifyWebhook } from "@/lib/shopify-client";

export const runtime = "nodejs";

const ProductUpdateSchema = z.object({
  variants: z
    .array(
      z.object({
        id: z.number(),
        sku: z.string().nullable().optional(),
        title: z.string().optional(),
        inventory_quantity: z.number().nullable().optional()
      })
    )
    .default([])
});

export async function POST(request: Request) {
  const topic = request.headers.get("x-shopify-topic") || "";
  const shopDomain = request.headers.get("x-shopify-shop-domain") || "demo-shop.myshopify.com";
  const signature = request.headers.get("x-shopify-hmac-sha256");

  const rawBody = await request.text();

  if (!verifyShopifyWebhook(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid Shopify webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(rawBody) as unknown;

  if (topic === "orders/create" || topic === "orders/paid") {
    const sales = extractVariantSalesFromOrder(payload);

    await enqueueVariantIngest({
      shopDomain,
      source: "shopify_order",
      sales
    });

    return NextResponse.json({ received: true, queued: sales.length });
  }

  if (topic === "products/update") {
    const parsed = ProductUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      return NextResponse.json({ received: true, updated: 0 });
    }

    const existing = await listVariantMetrics(shopDomain);
    const byVariant = new Map(existing.map((item) => [item.variantId, item]));
    const now = new Date().toISOString();

    const updates = parsed.data.variants.map((variant) => {
      const current = byVariant.get(String(variant.id));

      return {
        shopDomain,
        variantId: String(variant.id),
        sku: variant.sku ?? current?.sku ?? `SKU-${variant.id}`,
        title: variant.title ?? current?.title ?? `Variant ${variant.id}`,
        inventory: variant.inventory_quantity ?? current?.inventory ?? 0,
        sold30d: current?.sold30d ?? 0,
        revenue30d: current?.revenue30d ?? 0,
        marginPct: current?.marginPct ?? 40,
        returns30d: current?.returns30d ?? 0,
        daysSinceLastSale: current?.daysSinceLastSale ?? 0,
        updatedAt: now
      };
    });

    await upsertVariantMetrics(shopDomain, updates);

    return NextResponse.json({ received: true, updated: updates.length });
  }

  return NextResponse.json({ received: true, ignoredTopic: topic });
}
