import { createHmac, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";
import { z } from "zod";

import { savePurchase } from "@/lib/database";

export const runtime = "nodejs";

const LemonWebhookSchema = z.object({
  meta: z
    .object({
      event_name: z.string()
    })
    .optional(),
  data: z
    .object({
      id: z.string().optional(),
      attributes: z
        .object({
          user_email: z.string().email().optional(),
          total: z.number().optional(),
          currency: z.string().optional()
        })
        .optional()
    })
    .optional()
});

function verifySignature(rawBody: string, signature: string | null, secret: string | undefined): boolean {
  if (!secret || !signature) {
    return false;
  }

  const digest = createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expected = Buffer.from(digest);
  const actual = Buffer.from(signature);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature");
  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;

  if (secret && !verifySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }
  const parsed = LemonWebhookSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }

  const eventName = parsed.data.meta?.event_name;
  const email = parsed.data.data?.attributes?.user_email;

  if ((eventName === "order_created" || eventName === "subscription_created") && email) {
    await savePurchase({
      email,
      provider: "lemonsqueezy",
      externalId: parsed.data.data?.id ?? "unknown",
      amountCents: parsed.data.data?.attributes?.total ?? 0,
      currency: parsed.data.data?.attributes?.currency ?? "usd",
      status: "paid"
    });
  }

  return NextResponse.json({ received: true });
}
