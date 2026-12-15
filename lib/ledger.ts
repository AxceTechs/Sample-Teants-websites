import { format, intervalToDuration, parseISO, formatDuration } from "date-fns";
import type { Pool, PoolClient } from "pg";
import { toMinor } from "./money";
import { arrears, charges, paidUntil, redOn, rentColour, sinceText, type Charge, type Terms } from "./rent";
export const LEASES = `SELECT l.*, u.label, h.id AS house_id, h.nickname, h.address, t.id AS tenant_id, t.full_name, t.phone, t.is_owner,
  COALESCE((SELECT sum(amount) FROM payments p WHERE p.lease_id=l.id AND p.voided_at IS NULL),0) AS paid
  FROM leases l JOIN units u ON u.id=l.unit_id JOIN houses h ON h.id=u.house_id
  LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id`;
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Douala" });
export const day = (d: string) => format(parseISO(d), "dd MMM yyyy");
export const overdue = (due: string) => due === today() ? "Due today" :
  `Overdue ${formatDuration(intervalToDuration({ start: parseISO(due), end: parseISO(today()) }), { format: ["years", "months", "days"] })}`;
export function statusLine(l: { list: Charge[] }) {
  const red = l.list.find((c) => rentColour(c, today()) === "notpaid");
  if (red) return `Not paid since ${day(red.start)} (${sinceText(red.start, today())}).`;
  const yellow = l.list.find((c) => rentColour(c, today()) === "pending");
  return yellow ? `Due ${day(yellow.start)}. Turns red on ${day(redOn(yellow))}.` : "";
}
export async function ledger(db: Pool | PoolClient, where = "", args: string[] = []) {
  const { rows } = await db.query(`${LEASES} ${where}`, args);
  return rows.map((l) => {
    const terms: Terms = { start: l.start_date, end: l.end_date, trackFrom: l.track_from, count: l.period_count, unit: l.period_unit, amount: toMinor(l.rent_amount), opening: toMinor(String(l.opening_balance ?? 0)),
      history: l.rent_history.map((x: { until: string; amount: number }) => ({ until: x.until, amount: toMinor(String(x.amount)) })) };
    const mode: "income" | "none" | "outgoing" = l.rent_mode ?? (l.is_owner ? "none" : "income");
    const list = mode === "none" ? [] : charges(terms, today(), toMinor(l.paid));
    const sofar = list.filter((c) => c.start <= today());
    const split = (k: string) => sofar.filter((c) => rentColour(c, today()) === k).reduce((s, c) => s + c.due - c.paid, 0);
    const score = { expected: sofar.reduce((s, c) => s + c.due, 0), paid: sofar.reduce((s, c) => s + Math.min(c.paid, c.due), 0), ahead: list.filter((c) => c.start > today()).reduce((s, c) => s + c.paid, 0) };
    return { ...l, mode, score, pendingOwed: split("pending"), redOwed: split("notpaid"), terms, list, owed: arrears(list, today()), until: paidUntil(list), colour: mode === "none" ? "owner" : ((cols) => cols.includes("notpaid") ? "notpaid" : cols.includes("pending") ? "pending" : "paid")(list.filter((c) => c.start <= today()).map((c) => rentColour(c, today()))), since: list.find((c) => c.start <= today() && c.paid < c.due)?.start };
  });
}
