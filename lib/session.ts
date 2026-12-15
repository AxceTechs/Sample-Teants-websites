import { jwtVerify, SignJWT } from "jose";
const key = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(s);
};
export const idleMinutes = () => Number(process.env.SESSION_IDLE_MINUTES) || 20;
const maxHours = () => Number(process.env.SESSION_MAX_HOURS) || 12;
/** The token lasts only the idle time. `start` is kept so the hard limit still counts. */
export const sign = (user: string, start = Math.floor(Date.now() / 1000)) =>
  new SignJWT({ user, start }).setProtectedHeader({ alg: "HS256" }).setExpirationTime(`${idleMinutes()}m`).sign(key());
async function read(token?: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const user = String(payload.user), start = Number(payload.start ?? 0);
    if (!start || Date.now() / 1000 - start > maxHours() * 3600) return null;
    return (process.env.APP_USERS ?? "").split("|").some((p) => p.startsWith(`${user}:`)) ? { user, start } : null;
  } catch { return null; }
}
export async function verify(token?: string) { return (await read(token))?.user ?? null; }
export async function renew(token?: string) { const s = await read(token); return s ? sign(s.user, s.start) : null; }
