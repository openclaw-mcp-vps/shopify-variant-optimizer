import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

export const ShopifyOrderWebhookSchema = z.object({
  line_items: z
    .array(
      z.object({
        variant_id: z.number().nullable(),
        sku: z.string().nullable().optional(),
        name: z.string(),
        quantity: z.number(),
        price: z.string().or(z.number()),
        product_id: z.number().nullable().optional()
      })
    )
    .default([])
});

export type ShopifyVariantSale = {
  variantId: string;
  sku: string;
  title: string;
  units: number;
  revenue: number;
};

export function sanitizeShopDomain(shop: string): string | null {
  const normalized = shop.trim().toLowerCase();

  if (/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(normalized)) {
    return normalized;
  }

  return null;
}

export function getShopifyRedirectUri(): string {
  const appUrl = process.env.SHOPIFY_APP_URL;
  if (!appUrl) {
    throw new Error("SHOPIFY_APP_URL is not configured");
  }

  return `${appUrl.replace(/\/$/, "")}/api/shopify/auth`;
}

export function getShopifyInstallUrl(shopDomain: string, state: string): string {
  const apiKey = process.env.SHOPIFY_API_KEY;
  const scopes = process.env.SHOPIFY_SCOPES || "read_orders,read_products";

  if (!apiKey) {
    throw new Error("SHOPIFY_API_KEY is not configured");
  }

  const params = new URLSearchParams({
    client_id: apiKey,
    scope: scopes,
    redirect_uri: getShopifyRedirectUri(),
    state
  });

  return `https://${shopDomain}/admin/oauth/authorize?${params.toString()}`;
}

export async function exchangeCodeForAccessToken(shopDomain: string, code: string): Promise<string> {
  const apiKey = process.env.SHOPIFY_API_KEY;
  const apiSecret = process.env.SHOPIFY_API_SECRET;

  if (!apiKey || !apiSecret) {
    throw new Error("SHOPIFY_API_KEY and SHOPIFY_API_SECRET are required");
  }

  const response = await fetch(`https://${shopDomain}/admin/oauth/access_token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      client_id: apiKey,
      client_secret: apiSecret,
      code
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Shopify token exchange failed (${response.status}): ${body}`);
  }

  const json = (await response.json()) as { access_token?: string };
  if (!json.access_token) {
    throw new Error("Shopify token exchange did not return access_token");
  }

  return json.access_token;
}

export function verifyShopifyWebhook(rawBody: string, headerHmac: string | null): boolean {
  const apiSecret = process.env.SHOPIFY_API_SECRET;

  if (!apiSecret || !headerHmac) {
    return false;
  }

  const digest = createHmac("sha256", apiSecret).update(rawBody, "utf8").digest("base64");

  const expected = Buffer.from(digest);
  const actual = Buffer.from(headerHmac);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export function verifyShopifyOAuthHmac(searchParams: URLSearchParams): boolean {
  const apiSecret = process.env.SHOPIFY_API_SECRET;
  const providedHmac = searchParams.get("hmac");

  if (!apiSecret || !providedHmac) {
    return false;
  }

  const cloned = new URLSearchParams(searchParams);
  cloned.delete("hmac");
  cloned.delete("signature");

  const message = [...cloned.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

  const calculated = createHmac("sha256", apiSecret).update(message, "utf8").digest("hex");

  const expected = Buffer.from(calculated);
  const actual = Buffer.from(providedHmac);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export function extractVariantSalesFromOrder(payload: unknown): ShopifyVariantSale[] {
  const parsed = ShopifyOrderWebhookSchema.safeParse(payload);
  if (!parsed.success) {
    return [];
  }

  return parsed.data.line_items
    .filter((line) => line.variant_id)
    .map((line) => ({
      variantId: String(line.variant_id),
      sku: line.sku ?? "",
      title: line.name,
      units: line.quantity,
      revenue: Number(line.price) * line.quantity
    }));
}
