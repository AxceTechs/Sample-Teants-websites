import { jwtVerify, SignJWT } from "jose";
const key = () => {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(s);
};
export const sign = (user: string) =>
  new SignJWT({ user }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
export async function verify(token?: string) {
  if (!token) return null;
  try {
    const user = String((await jwtVerify(token, key())).payload.user);
    const known = (process.env.APP_USERS ?? "").split("|").some((p) => p.startsWith(`${user}:`));
    return known ? user : null;
  } catch { return null; }
}
