import Link from "next/link";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { pool } from "@/lib/db/client";
import { ledger, today } from "@/lib/ledger";
import { money, toMinor, type Currency } from "@/lib/money";
import { Stat } from "./ui";
const MONTH = `SELECT p.currency, CASE WHEN COALESCE(l.rent_mode, CASE WHEN t.is_owner THEN 'none' ELSE 'income' END)='outgoing' THEN 'out' ELSE 'in' END AS dir, sum(p.amount) AS total
  FROM payments p JOIN leases l ON l.id=p.lease_id LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id
  WHERE p.voided_at IS NULL AND to_char(p.paid_on,'YYYY-MM')=to_char(now() AT TIME ZONE 'Africa/Douala','YYYY-MM') GROUP BY 1, 2`;
export async function Dashboard() {
  const [counts, all, month] = await Promise.all([
    pool.query("SELECT (SELECT count(*) FROM houses)::int AS houses, count(*)::int AS units, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id AND end_date IS NULL))::int AS empty FROM units u WHERE archived_at IS NULL"),
    ledger(pool), pool.query(MONTH)]);
  const c = counts.rows[0];
  const late = all.filter((l) => l.since && l.mode !== "outgoing");
  const weOwe = all.filter((l) => l.since && l.mode === "outgoing");
  const warn = Number(process.env.NEXT_PUBLIC_EXPIRY_WARN_DAYS) || 7;
  const soon = all.filter((l) => !l.end_date && !l.since && l.until).map((l) => ({ ...l, days: differenceInCalendarDays(parseISO(l.until), parseISO(today())) })).filter((l) => l.days >= 0 && l.days <= warn);
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Houses" value={c.houses} /><Stat label="Units" value={c.units} /><Stat label="Empty" value={c.empty} /><Stat label="Unpaid rent" value={late.length} tone="danger" />
      </div>
      {(["XAF", "NGN"] as Currency[]).map((cur) => { const owed = late.filter((l) => l.currency === cur).reduce((s, l) => s + l.owed, 0);
        return owed > 0 && <Link key={cur} href="/arrears" className="panel block font-bold text-danger">Money still owed: {money(owed, cur)}</Link>; })}
      {weOwe.length > 0 && <Link href="/arrears?tab=we" className="panel block font-bold text-warn">Rent we must pay: {(["XAF", "NGN"] as Currency[]).map((cur) => ({ cur, sum: weOwe.filter((l) => l.currency === cur).reduce((s, l) => s + l.owed, 0) })).filter((x) => x.sum > 0).map((x) => money(x.sum, x.cur)).join(" · ")}</Link>}
      {(["XAF", "NGN"] as Currency[]).map((cur) => { const get = (dir: string) => toMinor(String(month.rows.find((r) => r.currency === cur && r.dir === dir)?.total ?? 0));
        return (get("in") || get("out")) ? <div key={cur} className="panel space-y-1"><p>Received this month: <b>{money(get("in"), cur)}</b></p>{get("out") > 0 && <p>Paid out this month: <b>{money(get("out"), cur)}</b></p>}{get("out") > 0 && <p>Net: <b>{money(get("in") - get("out"), cur)}</b></p>}</div> : null; })}
      {soon.map((l) => <Link key={l.id} href={`/tenants/${l.tenant_id}`} className="panel block text-warn">{l.full_name}, {l.nickname}, {l.label}: {l.days === 0 ? "rent expires today" : `rent expires in ${l.days} day(s)`}</Link>)}
    </section>
  );
}
