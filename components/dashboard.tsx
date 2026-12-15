import Link from "next/link";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { pool } from "@/lib/db/client";
import { ledger, today } from "@/lib/ledger";
import { money, toMinor, type Currency } from "@/lib/money";
import { ArrowDownToLine, Clock, Coins, House } from "lucide-react";
import { Legend, Ring, StatusBar, Summary } from "./charts";
import { load, tally, type Seg } from "@/lib/stats";
const MONTH = `SELECT p.currency, CASE WHEN COALESCE(l.rent_mode, CASE WHEN t.is_owner THEN 'none' ELSE 'income' END)='outgoing' THEN 'out' ELSE 'in' END AS dir, sum(p.amount) AS total
  FROM payments p JOIN leases l ON l.id=p.lease_id LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id
  WHERE p.voided_at IS NULL AND to_char(p.paid_on,'YYYY-MM')=to_char(now() AT TIME ZONE 'Africa/Douala','YYYY-MM') GROUP BY 1, 2`;
export async function Dashboard() {
  const [counts, all, month] = await Promise.all([
    pool.query("SELECT (SELECT count(*) FROM houses)::int AS houses, count(*)::int AS units, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id AND end_date IS NULL))::int AS empty FROM units u WHERE archived_at IS NULL"),
    ledger(pool), pool.query(MONTH)]);
  const st = await load(all);
  const c = counts.rows[0];
  const late = all.filter((l) => l.since && l.mode !== "outgoing");
  const weOwe = all.filter((l) => l.since && l.mode === "outgoing");
  const warn = Number(process.env.NEXT_PUBLIC_EXPIRY_WARN_DAYS) || 7;
  const soon = all.filter((l) => !l.end_date && !l.since && l.until).map((l) => ({ ...l, days: differenceInCalendarDays(parseISO(l.until), parseISO(today())) })).filter((l) => l.days >= 0 && l.days <= warn);
  return (
    <section className="space-y-3">
      <TopCards all={all} month={month.rows} soon={soon.length} segs={st.segs} />
      {(["XAF", "NGN"] as Currency[]).map((cur) => { const owed = late.filter((l) => l.currency === cur).reduce((s, l) => s + l.owed, 0);
        return owed > 0 && <Link key={cur} href="/arrears" className="panel block font-bold text-danger">Money still owed: {money(owed, cur)}</Link>; })}
      {weOwe.length > 0 && <Link href="/arrears?tab=we" className="panel block font-bold text-warn">Rent we must pay: {(["XAF", "NGN"] as Currency[]).map((cur) => ({ cur, sum: weOwe.filter((l) => l.currency === cur).reduce((s, l) => s + l.owed, 0) })).filter((x) => x.sum > 0).map((x) => money(x.sum, x.cur)).join(" · ")}</Link>}
      {(["XAF", "NGN"] as Currency[]).map((cur) => { const get = (dir: string) => toMinor(String(month.rows.find((r) => r.currency === cur && r.dir === dir)?.total ?? 0));
        return (get("in") || get("out")) ? <div key={cur} className="panel space-y-1"><p>Received this month: <b>{money(get("in"), cur)}</b></p>{get("out") > 0 && <p>Paid out this month: <b>{money(get("out"), cur)}</b></p>}{get("out") > 0 && <p>Net: <b>{money(get("in") - get("out"), cur)}</b></p>}</div> : null; })}
      {soon.map((l) => <Link key={l.id} href={`/tenants/${l.tenant_id}`} className="panel block text-warn">{l.full_name}, {l.nickname}, {l.label}: {l.days === 0 ? "rent expires today" : `rent expires in ${l.days} day(s)`}</Link>)}
    </section>
  );
}

type Row = { currency: string; dir: string; total: string };
function TopCards({ all, month, soon, segs }: { all: Awaited<ReturnType<typeof ledger>>; month: Row[]; soon: number; segs: Seg[] }) {
  const t = tally(segs), cur: Currency[] = ["XAF", "NGN"];
  const live = all.filter((l) => l.since && l.mode === "income");
  const owed = cur.map((c) => { const mine = live.filter((l) => l.currency === c); return { c, y: mine.reduce((s, l) => s + l.pendingOwed, 0), r: mine.reduce((s, l) => s + l.redOwed, 0) }; }).filter((x) => x.y + x.r > 0);
  const got = cur.map((c) => ({ c, v: toMinor(String(month.find((r) => r.currency === c && r.dir === "in")?.total ?? 0)) })).filter((x) => x.v > 0);
  const card = "panel space-y-1";
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Link href="/arrears" className={card}><Coins size={22} /><span className="block text-sm text-muted">Money still owed</span>
          {owed.length ? owed.map((x) => <span key={x.c} className="block"><b className="text-lg">{money(x.y + x.r, x.c)}</b><span className="block text-xs"><span className="text-warn">{money(x.y, x.c)} pending</span> · <span className="text-danger">{money(x.r, x.c)} not paid</span></span></span>) : <b className="block text-lg text-ok">Nothing owed</b>}</Link>
        <Link href="/receipts" className={card}><ArrowDownToLine size={22} /><span className="block text-sm text-muted">Received this month</span>{got.length ? got.map((x) => <b key={x.c} className="block text-lg">{money(x.v, x.c)}</b>) : <b className="block text-lg">0</b>}</Link>
        <div className={`${card} flex items-center gap-3`}><Ring value={t.lived} total={t.total} /><span className="min-w-0"><House size={18} /><span className="block text-sm text-muted">Apartments lived in</span><b className="block text-lg">{t.lived} of {t.total}</b><span className="text-xs text-muted">{t.empty} empty</span></span></div>
        <div className={card}><Clock size={22} /><span className="block text-sm text-muted">Rent running out soon</span><b className="block text-lg">{soon} {soon === 1 ? "tenant" : "tenants"}</b></div>
      </div>
      <div className="panel space-y-2"><h2 className="font-display text-xl">Rent health</h2><StatusBar segs={segs} /><Summary t={t} /><Legend /></div>
    </div>
  );
}
