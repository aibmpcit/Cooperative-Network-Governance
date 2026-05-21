import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Role-based route access mapping
const routePermissions: Record<string, string[]> = {
  "/dashboard/users": ["Super Admin"],
  "/dashboard/audit-trail": ["Super Admin"],
  "/dashboard/officers": ["Super Admin", "Board Secretary"],
  "/dashboard/trainings": ["Super Admin", "HR Development Specialist"],
  "/dashboard/reference-data": ["Super Admin", "Board Secretary"],
};

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Get the session using NextAuth auth()
  const session = await auth();
  const isLoggedIn = !!session?.user;
  const userRole = session?.user?.role;

  // Allow public assets and API routes
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.startsWith("/favicon") ||
    pathname.startsWith("/logo") ||
    pathname === "/login"
  ) {
    return NextResponse.next();
  }

  // Redirect unauthenticated users to login
  if (!isLoggedIn && pathname !== "/login") {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Redirect authenticated users away from login
  if (isLoggedIn && pathname === "/login") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Redirect root to dashboard
  if (isLoggedIn && pathname === "/") {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  // Check role-based access
  if (isLoggedIn && userRole) {
    for (const [route, allowedRoles] of Object.entries(routePermissions)) {
      if (pathname.startsWith(route) && !allowedRoles.includes(userRole)) {
        return NextResponse.redirect(new URL("/dashboard", req.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|logo.png|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)).*)"],
};
