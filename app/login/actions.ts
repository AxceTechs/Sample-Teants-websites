"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sign } from "@/lib/session";
const hash = (s: string) => createHash("sha256").update(s).digest();
export async function login(_: string, form: FormData) {
  const name = String(form.get("username")), pass = String(form.get("password"));
  const entry = (process.env.APP_USERS ?? "").split("|").find((p) => p.startsWith(`${name}:`));
  const ok = timingSafeEqual(hash(pass), hash(entry?.slice(name.length + 1) ?? ""));
  if (!entry || !ok) {
    await new Promise((r) => setTimeout(r, 500));
    return "Wrong username or password";
  }
  (await cookies()).set("session", await sign(name), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: (Number(process.env.SESSION_IDLE_MINUTES) || 20) * 60, path: "/" });
  redirect("/");
}
