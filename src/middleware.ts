import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") || "").toLowerCase();
  const pathname = req.nextUrl.pathname;
  const isAdminHost =
    host.startsWith("admin.") ||
    host.endsWith(":3001") ||
    process.env.APP_SURFACE === "admin";

  // Subdomain / Separate Admin Port Routing:
  // When accessed via admin.jeevanrestaurant.com, admin.localhost:3000, or port 3001,
  // serve the dedicated Owner Admin Dashboard Website at root.
  if (isAdminHost && !pathname.startsWith("/api") && !pathname.startsWith("/_next") && !pathname.startsWith("/images") && !pathname.startsWith("/owner-portal")) {
    const url = req.nextUrl.clone();
    url.pathname = pathname === "/" ? "/owner-portal" : `/owner-portal${pathname}`;
    const rewriteRes = NextResponse.rewrite(url);
    applySecurityHeaders(rewriteRes, req);
    return rewriteRes;
  }

  // Optional strict domain isolation in production so /owner-portal & /admin are 404 on customer domain
  if (
    process.env.STRICT_SUBDOMAIN_ISOLATION === "true" &&
    !isAdminHost &&
    (pathname.startsWith("/owner-portal") || pathname.startsWith("/admin"))
  ) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const res = NextResponse.next();
  applySecurityHeaders(res, req);
  return res;
}

function applySecurityHeaders(res: NextResponse, req: NextRequest) {
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set(
    "Permissions-Policy",
    "camera=(self), microphone=(), geolocation=()"
  );
  res.headers.set("X-XSS-Protection", "1; mode=block");
  if (process.env.NODE_ENV === "production") {
    res.headers.set(
      "Strict-Transport-Security",
      "max-age=63072000; includeSubDomains; preload"
    );
  }

  // Controlled CORS for API routes (supports Android app & separated domains)
  if (req.nextUrl.pathname.startsWith("/api/")) {
    const origin = req.headers.get("origin") || "";
    const allowedList = (process.env.ALLOWED_CORS_ORIGINS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (origin && allowedList.includes(origin)) {
      res.headers.set("Access-Control-Allow-Origin", origin);
      res.headers.set("Access-Control-Allow-Credentials", "true");
      res.headers.set(
        "Access-Control-Allow-Methods",
        "GET, POST, PUT, PATCH, DELETE, OPTIONS"
      );
      res.headers.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, X-CSRF-Token"
      );
    }
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
