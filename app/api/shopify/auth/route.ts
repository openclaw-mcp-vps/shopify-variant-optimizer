import { randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { upsertShopInstall } from "@/lib/database";
import {
  exchangeCodeForAccessToken,
  getShopifyInstallUrl,
  sanitizeShopDomain,
  verifyShopifyOAuthHmac
} from "@/lib/shopify-client";

export const runtime = "nodejs";

const OAuthParamsSchema = z.object({
  shop: z.string(),
  code: z.string().optional(),
  state: z.string().optional(),
  hmac: z.string().optional()
});

const OAUTH_STATE_COOKIE = "shopify_oauth_state";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const rawParams = Object.fromEntries(url.searchParams.entries());
  const parsed = OAuthParamsSchema.safeParse(rawParams);

  if (!parsed.success) {
    return NextResponse.json({ error: "Missing shop parameter" }, { status: 400 });
  }

  const shopDomain = sanitizeShopDomain(parsed.data.shop);
  if (!shopDomain) {
    return NextResponse.json({ error: "Invalid shop domain" }, { status: 400 });
  }

  if (!parsed.data.code) {
    const state = randomUUID();
    const installUrl = getShopifyInstallUrl(shopDomain, state);
    const response = NextResponse.redirect(installUrl);

    response.cookies.set(OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 10,
      path: "/"
    });

    return response;
  }

  const expectedState = request.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (!parsed.data.state || !expectedState || parsed.data.state !== expectedState) {
    return NextResponse.json({ error: "Invalid OAuth state" }, { status: 401 });
  }

  if (!verifyShopifyOAuthHmac(url.searchParams)) {
    return NextResponse.json({ error: "Invalid Shopify OAuth signature" }, { status: 401 });
  }

  try {
    const accessToken = await exchangeCodeForAccessToken(shopDomain, parsed.data.code);
    await upsertShopInstall(shopDomain, accessToken);

    const redirectUrl = new URL(`/dashboard?shop=${shopDomain}`, url.origin);
    const response = NextResponse.redirect(redirectUrl);
    response.cookies.set(OAUTH_STATE_COOKIE, "", {
      path: "/",
      maxAge: 0
    });

    return response;
  } catch (error) {
    return NextResponse.json(
      {
        error: `Shopify auth failed: ${(error as Error).message}`
      },
      { status: 500 }
    );
  }
}
