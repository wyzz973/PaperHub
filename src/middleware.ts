import { NextRequest, NextResponse } from "next/server";
import { getIronSession, type SessionOptions } from "iron-session";

interface SessionData {
  userId?: string;
  role?: string;
  isLoggedIn: boolean;
}

// Duplicate session options here to avoid importing from @/lib/session,
// which has a top-level `cookies` import from "next/headers" that is
// unavailable in the Edge middleware runtime.
const sessionOptions: SessionOptions = {
  password: process.env.SESSION_SECRET || "complex_password_at_least_32_characters_long",
  cookieName: "paper-presentation-session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
  },
};

const PUBLIC_PATHS = ["/login", "/share", "/api", "/_next", "/fonts", "/favicon.ico"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(path + "/"));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Allow public routes
  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Get session from request/response pair
  const response = NextResponse.next();
  const session = await getIronSession<SessionData>(request, response, sessionOptions);

  // Redirect to login if not authenticated
  if (!session.isLoggedIn || !session.userId) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Admin route protection
  if (pathname.startsWith("/admin") && session.role !== "ADMIN") {
    const homeUrl = new URL("/", request.url);
    return NextResponse.redirect(homeUrl);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except static files.
     * _next/static and _next/image are excluded by the PUBLIC_PATHS check
     * and also by this negative lookahead for extra safety.
     */
    "/((?!_next/static|_next/image).*)",
  ],
};
