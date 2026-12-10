import { addDays, addMonths, addWeeks, addYears, format, parseISO } from "date-fns";
export type Unit = "day" | "week" | "month" | "year";
export type Terms = { start: string; end?: string | null; trackFrom?: string | null; count: number; unit: Unit; amount: number; history?: { until: string; amount: number }[] };
export type Charge = { start: string; end: string; due: number; paid: number };
const add = { day: addDays, week: addWeeks, month: addMonths, year: addYears };
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const nth = (t: Terms, k: number) => iso(add[t.unit](parseISO(t.start), k * t.count));

/** Amounts are integer minor units. Periods before trackFrom are not billed. */
export function charges(t: Terms, today: string, paidTotal: number): Charge[] {
  const out: Charge[] = [];
  const limit = iso(addYears(parseISO(today), 5));
  let left = paidTotal, ahead = 0;
  for (let k = 0; ; k++) {
    const start = nth(t, k);
    if (t.end && start > t.end) break;
    if (start > today) {
      if (left <= 0 || ahead >= 60 || start > limit) break;
    }
    if (t.trackFrom && start < t.trackFrom) continue;
    if (start > today) ahead++;
    const due = t.history?.find((h) => start < h.until)?.amount ?? t.amount;
    const paid = Math.max(0, Math.min(left, due));
    left -= paid;
    out.push({ start, end: iso(addDays(parseISO(nth(t, k + 1)), -1)), due, paid });
  }
  return out;
}
export function state(c: Charge, today: string) {
  const future = c.start > today;
  if (c.paid >= c.due) return future ? "advance" : "paid";
  if (c.paid > 0) return future ? "advance_partial" : "partial";
  return future ? "upcoming" : "unpaid";
}
export const arrears = (cs: Charge[], today: string) =>
  cs.reduce((s, c) => s + (c.start <= today ? c.due - c.paid : 0), 0);
export function paidUntil(cs: Charge[]) {
  let until: string | null = null;
  for (const c of cs) { if (c.paid < c.due) break; until = c.end; }
  return until;
}
