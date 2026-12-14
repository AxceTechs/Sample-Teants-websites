import Link from "next/link";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { pool } from "@/lib/db/client";
import { ledger, today } from "@/lib/ledger";
import { money, type Currency } from "@/lib/money";
import { Stat } from "./ui";
export async function Dashboard() {
  const [counts, all] = await Promise.all([
    pool.query("SELECT (SELECT count(*) FROM houses)::int AS houses, count(*)::int AS units, count(*) FILTER (WHERE NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id AND end_date IS NULL))::int AS empty FROM units u WHERE archived_at IS NULL"),
    ledger(pool)]);
  const c = counts.rows[0];
  const late = all.filter((l) => l.since);
  const warn = Number(process.env.NEXT_PUBLIC_EXPIRY_WARN_DAYS) || 7;
  const soon = all.filter((l) => !l.end_date && !l.since && l.until).map((l) => ({ ...l, days: differenceInCalendarDays(parseISO(l.until), parseISO(today())) })).filter((l) => l.days >= 0 && l.days <= warn);
  return (
    <section className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Houses" value={c.houses} /><Stat label="Units" value={c.units} /><Stat label="Empty" value={c.empty} /><Stat label="Unpaid rent" value={late.length} tone="danger" />
      </div>
      {(["XAF", "NGN"] as Currency[]).map((cur) => { const owed = late.filter((l) => l.currency === cur).reduce((s, l) => s + l.owed, 0);
        return owed > 0 && <Link key={cur} href="/arrears" className="panel block font-bold text-danger">Money still owed: {money(owed, cur)}</Link>; })}
      {soon.map((l) => <Link key={l.id} href={`/tenants/${l.tenant_id}`} className="panel block text-warn">{l.full_name}, {l.nickname}, {l.label}: {l.days === 0 ? "rent expires today" : `rent expires in ${l.days} day(s)`}</Link>)}
    </section>
  );
}
