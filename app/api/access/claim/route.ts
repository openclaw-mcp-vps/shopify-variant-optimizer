import { NextResponse } from "next/server";
import { z } from "zod";

import { ACCESS_COOKIE_NAME, createAccessCookie } from "@/lib/access";
import { hasPaidPurchase } from "@/lib/database";

const ClaimSchema = z.object({
  email: z.string().email()
});

export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = ClaimSchema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid purchase email." }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const hasPurchase = await hasPaidPurchase(email);

  if (!hasPurchase) {
    return NextResponse.json(
      {
        error:
          "No paid subscription found for this email yet. Confirm checkout email and retry after webhook delivery."
      },
      { status: 403 }
    );
  }

  const cookieValue = await createAccessCookie(email);
  const response = NextResponse.json({ ok: true });

  response.cookies.set(ACCESS_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });

  return response;
}
