import { NextResponse, type NextRequest } from "next/server";
import { verify } from "./lib/session";
export async function proxy(req: NextRequest) {
  if (await verify(req.cookies.get("session")?.value)) return NextResponse.next();
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next|favicon.ico|defaults/|brand/|login).*)"] };
