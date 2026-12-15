import { pool } from "./db/client";
import { ledger } from "./ledger";
import { money, type Currency } from "./money";
export type Kind = "paid" | "pending" | "notpaid" | "owner" | "empty";
export type Seg = { unit: string; house: string; collection: string; c: Kind; out: boolean; lease?: Awaited<ReturnType<typeof ledger>>[number] };
/** One entry per apartment, with its rent colour. Empty apartments have no lease. */
export async function load(pre?: Awaited<ReturnType<typeof ledger>>) {
  const [units, leases] = await Promise.all([
    pool.query("SELECT u.id, u.house_id, h.collection_id FROM units u JOIN houses h ON h.id=u.house_id WHERE u.archived_at IS NULL"),
    pre ? Promise.resolve(pre.filter((l) => !l.end_date)) : ledger(pool, "WHERE l.end_date IS NULL")]);
  const by = new Map(leases.map((l) => [l.unit_id, l]));
  const segs: Seg[] = units.rows.map((u) => { const l = by.get(u.id); return { unit: u.id, house: u.house_id, collection: u.collection_id, c: (l ? l.colour : "empty") as Kind, out: l?.mode === "outgoing", lease: l }; });
  return { segs };
}
export function tally(segs: { c: Kind }[]) {
  const n = (k: Kind) => segs.filter((s) => s.c === k).length;
  return { paid: n("paid"), pending: n("pending"), notpaid: n("notpaid"), owner: n("owner"), empty: n("empty"), total: segs.length, lived: segs.length - n("empty") };
}
export function owedText(segs: Seg[]) {
  return (["XAF", "NGN"] as Currency[]).map((cur) => ({ cur, sum: segs.filter((s) => s.lease?.mode === "income" && s.lease.currency === cur).reduce((t, s) => t + s.lease!.owed, 0) }))
    .filter((x) => x.sum > 0).map((x) => money(x.sum, x.cur)).join(" · ");
}
