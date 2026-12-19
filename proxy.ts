import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

const SECURE_COOKIE = "__Secure-authjs.session-token";

/**
 * First gate only: sends visitors without a session to the sign-in page. Every page and
 * server action checks the account and role again against the database.
 *
 * It only reads the session. Auth.js's own wrapper also re-issues the cookie on every response,
 * so a page still loading in the background during "Log out" would sign the person back in.
 */
export default async function proxy(req: NextRequest) {
  const secureCookie = req.cookies.getAll().some((c) => c.name.startsWith(SECURE_COOKIE));
  const token = await getToken({ req, secret: process.env.AUTH_SECRET, secureCookie });
  if (token?.uid) return NextResponse.next();
  // Server actions answer for themselves with a "session expired" message.
  if (req.headers.has("next-action")) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}

export const config = { matcher: ["/dashboard/:path*"] };
