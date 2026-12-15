import { addDays, addMonths, addWeeks, addYears, format, formatDuration, intervalToDuration, parseISO } from "date-fns";
export type Unit = "day" | "week" | "month" | "year";
export type Terms = { start: string; end?: string | null; trackFrom?: string | null; count: number; unit: Unit; amount: number; opening?: number; history?: { until: string; amount: number }[] };
export type Charge = { start: string; end: string; due: number; paid: number; opening?: boolean };
const add = { day: addDays, week: addWeeks, month: addMonths, year: addYears };
const iso = (d: Date) => format(d, "yyyy-MM-dd");
const nth = (t: Terms, k: number) => iso(add[t.unit](parseISO(t.start), k * t.count));

/** Amounts are integer minor units. Periods before trackFrom are not billed. */
export function charges(t: Terms, today: string, paidTotal: number): Charge[] {
  const out: Charge[] = [];
  const limit = iso(addYears(parseISO(today), 5));
  let left = paidTotal, ahead = 0;
  if (t.opening && t.opening > 0) { const d = t.trackFrom ?? t.start, paid = Math.min(left, t.opening); left -= paid; out.push({ start: d, end: d, due: t.opening, paid, opening: true }); }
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
export type Colour = "paid" | "ahead" | "pending" | "notpaid" | "notdue";
const grace = () => Number(process.env.NEXT_PUBLIC_GRACE_MONTHS ?? 1);
/** The date a late rent line turns red. */
export const redOn = (c: Charge, months = grace()) => iso(addMonths(parseISO(c.start), months));
export function rentColour(c: Charge, today: string, months = grace()): Colour {
  if (c.paid >= c.due) return c.start > today ? "ahead" : "paid";
  if (c.start > today) return c.paid > 0 ? "ahead" : "notdue";
  return today < redOn(c, months) ? "pending" : "notpaid";
}
/** "2 months 13 days" between two dates. */
export const sinceText = (from: string, to: string) =>
  formatDuration(intervalToDuration({ start: parseISO(from), end: parseISO(to) }), { format: ["years", "months", "days"] }) || "today";
export const arrears = (cs: Charge[], today: string) =>
  cs.reduce((s, c) => s + (c.start <= today ? c.due - c.paid : 0), 0);
/** Start of the first rent month that is not fully paid (or the next one if all are paid). */
export const firstOpenStart = (cs: Charge[]) => {
  const rent = cs.filter((c) => !c.opening);
  return rent.find((c) => c.paid < c.due)?.start ?? (rent.length ? iso(addDays(parseISO(rent[rent.length - 1].end), 1)) : null);
};
export function paidUntil(cs: Charge[]) {
  let until: string | null = null;
  for (const c of cs) { if (c.paid < c.due) break; until = c.end; }
  return until;
}
