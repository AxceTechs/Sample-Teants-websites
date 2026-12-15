import { Check } from "lucide-react";
import type { Kind, tally } from "@/lib/stats";
const colour: Record<Kind, string> = { paid: "rgb(var(--ok))", pending: "rgb(var(--warn))", notpaid: "rgb(var(--danger))", owner: "rgb(139 92 246)", empty: "rgb(var(--muted) / 0.35)" };
const order: Kind[] = ["paid", "pending", "notpaid", "owner", "empty"];
const stripes = (c: string) => `repeating-linear-gradient(45deg, ${c} 0 4px, transparent 4px 8px)`;
/** One segment per apartment. Striped segments are apartments where we pay rent. */
export function StatusBar({ segs }: { segs: { c: Kind; out?: boolean }[] }) {
  const sorted = [...segs].sort((a, b) => order.indexOf(a.c) - order.indexOf(b.c));
  if (!sorted.length) return <span className="block h-3 rounded-full bg-line/10" />;
  const blocks = sorted.length > 40 ? order.map((k) => ({ c: k, n: sorted.filter((s) => s.c === k).length, out: false })).filter((b) => b.n) : sorted.map((s) => ({ c: s.c, n: 1, out: !!s.out }));
  return (
    <span role="img" aria-label={`${segs.length} apartments`} className="flex h-3 gap-0.5 overflow-hidden rounded-full">
      {blocks.map((b, i) => <span key={i} style={{ flexGrow: b.n, background: b.out ? stripes(colour[b.c]) : colour[b.c], boxShadow: b.out ? `inset 0 0 0 1px ${colour[b.c]}` : undefined }} className="min-w-1" />)}
    </span>
  );
}
export function Summary({ t }: { t: { notpaid: number; pending: number; total: number } }) {
  if (!t.total) return <span className="block text-sm text-muted">No apartments yet</span>;
  if (!t.notpaid && !t.pending) return <span className="flex items-center gap-1 text-sm text-ok"><Check size={14} />All paid up</span>;
  return <span className="block text-sm"><span className="text-danger">{t.notpaid} not paid</span> · <span className="text-warn">{t.pending} pending</span></span>;
}
export function Legend() {
  const items: [Kind, string][] = [["paid", "Paid"], ["pending", "Pending"], ["notpaid", "Not paid"], ["owner", "Owner uses it"], ["empty", "Empty"]];
  return <span className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">{items.map(([k, l]) => <span key={k} className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colour[k] }} />{l}</span>)}<span>Stripes: we pay rent</span></span>;
}
export function ProgressBar({ paid, expected, c }: { paid: number; expected: number; c: Kind }) {
  return <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line/10"><span className="block h-full rounded-full" style={{ width: `${expected ? Math.min(100, (paid / expected) * 100) : 100}%`, background: colour[c] }} /></span>;
}
export function Ring({ value, total }: { value: number; total: number }) {
  const r = 26, len = 2 * Math.PI * r, f = total ? value / total : 0;
  return <svg width="72" height="72" viewBox="0 0 72 72" role="img" aria-label={`${value} of ${total}`} className="shrink-0 -rotate-90"><circle cx="36" cy="36" r={r} fill="none" strokeWidth="9" stroke="rgb(var(--line) / 0.12)" /><circle cx="36" cy="36" r={r} fill="none" strokeWidth="9" strokeLinecap="round" stroke="rgb(var(--blue-hi))" strokeDasharray={`${len * f} ${len}`} /></svg>;
}
type T = ReturnType<typeof tally>;
export function Chips({ t }: { t: T }) {
  const c: [string, number, string][] = [["Paid", t.paid, "badge-ok"], ["Pending", t.pending, "badge-warn"], ["Not paid", t.notpaid, "badge-danger"], ["Owner", t.owner, "badge-owner"], ["Empty", t.empty, ""]];
  return <span className="flex flex-wrap gap-1.5">{c.filter(([, n]) => n > 0).map(([l, n, b]) => <span key={l} className={`badge ${b}`}>{n} {l}</span>)}</span>;
}
/** Ring chart and count chips. Used where there are many houses, instead of a long bar. */
export function Overview({ t }: { t: T }) {
  const counted = t.total - t.empty - t.owner;
  return (
    <div className="flex flex-wrap items-center gap-4"><Ring value={t.paid} total={counted} />
      <div className="space-y-2"><p><b>{t.paid} of {counted}</b> apartments paid</p><Chips t={t} /></div></div>
  );
}
