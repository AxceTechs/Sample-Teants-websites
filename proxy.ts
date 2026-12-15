import { NextResponse, type NextRequest } from "next/server";
import { idleMinutes, renew } from "./lib/session";
export async function proxy(req: NextRequest) {
  const fresh = await renew(req.cookies.get("session")?.value);
  if (!fresh) {
    const out = NextResponse.redirect(new URL("/login", req.url));
    out.cookies.delete("session");
    return out;
  }
  const res = NextResponse.next();
  const prefetch = req.headers.get("next-router-prefetch") || req.headers.get("purpose") === "prefetch";
  if (!prefetch) res.cookies.set("session", fresh, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: idleMinutes() * 60, path: "/" });
  return res;
}
export const config = { matcher: ["/((?!_next|favicon.ico|defaults/|brand/|login|session/logout).*)"] };
