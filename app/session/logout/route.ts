import { cookies } from "next/headers";
import { NextResponse } from "next/server";
export async function GET(req: Request) {
  (await cookies()).delete("session");
  return NextResponse.redirect(new URL(`/login${new URL(req.url).searchParams.has("idle") ? "?idle=1" : ""}`, req.url));
}
