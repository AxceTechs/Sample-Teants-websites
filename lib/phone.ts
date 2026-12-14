export type Cur = "XAF" | "NGN";
/** Phone number with its country code: +237 for XAF, +234 for Naira. */
export function showPhone(raw: string, currency: Cur): string {
  const s = raw.trim().replace(/[\s\-().]/g, "");
  if (s.startsWith("+")) return s;
  if (s.startsWith("00")) return "+" + s.slice(2);
  const code = currency === "XAF" ? "237" : "234", full = currency === "XAF" ? 12 : 13;
  if (s.startsWith(code) && s.length === full) return "+" + s;
  return "+" + code + s.replace(/^0+/, "");
}
/** Last 9 digits, so different ways of typing one number match. */
export const phoneKey = (raw: string) => { const d = raw.replace(/\D/g, ""); return d.length >= 7 ? d.slice(-9) : null; };
export const nameKey = (n: string) => n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
