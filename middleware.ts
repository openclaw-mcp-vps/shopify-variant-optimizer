import { NextRequest, NextResponse } from "next/server";

import { ACCESS_COOKIE_NAME, verifyAccessCookie } from "@/lib/access";

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const access = await verifyAccessCookie(token);

  if (!access) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/unlock";
    redirectUrl.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"]
};
