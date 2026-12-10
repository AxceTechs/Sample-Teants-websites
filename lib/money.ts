export type Currency = "XAF" | "NGN";
export const toMinor = (v: string) => Math.round(Number(v) * 100);
export function money(minor: number, c: Currency) {
  const d = c === "XAF" ? 0 : 2;
  const n = (minor / 100).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  return c === "XAF" ? `${n} XAF` : `₦${n}`;
}
