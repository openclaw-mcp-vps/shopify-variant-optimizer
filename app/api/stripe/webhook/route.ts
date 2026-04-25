import { NextResponse } from "next/server";
import Stripe from "stripe";

import { savePurchase } from "@/lib/database";

export const runtime = "nodejs";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder");

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Missing STRIPE_WEBHOOK_SECRET" }, { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing stripe-signature header" }, { status: 400 });
  }

  const payload = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(payload, signature, webhookSecret);
  } catch (error) {
    return NextResponse.json(
      {
        error: `Webhook signature verification failed: ${(error as Error).message}`
      },
      { status: 400 }
    );
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const email = session.customer_details?.email ?? session.customer_email;

    if (email) {
      await savePurchase({
        email,
        provider: "stripe",
        externalId: session.id,
        amountCents: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        status: "paid",
        metadata: {
          mode: session.mode,
          paymentStatus: session.payment_status
        }
      });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    const email = session.customer_details?.email ?? session.customer_email;

    if (email) {
      await savePurchase({
        email,
        provider: "stripe",
        externalId: session.id,
        amountCents: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        status: "refunded",
        metadata: {
          mode: session.mode,
          paymentStatus: session.payment_status,
          reason: "session_expired"
        }
      });
    }
  }

  return NextResponse.json({ received: true });
}
