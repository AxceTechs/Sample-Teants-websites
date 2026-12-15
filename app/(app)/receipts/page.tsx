import Link from "next/link";
import { format, parseISO, subMonths } from "date-fns";
import { Download } from "lucide-react";
import { Empty, Header, ghost } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { day, today } from "@/lib/ledger";
import { money, toMinor, type Currency } from "@/lib/money";
export const dynamic = "force-dynamic";
const DIR = `CASE WHEN COALESCE(l.rent_mode, CASE WHEN t.is_owner THEN 'none' ELSE 'income' END)='outgoing' THEN 'out' ELSE 'in' END`;
const FROM = `FROM payments p JOIN leases l ON l.id=p.lease_id LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id`;
const how: Record<string, string> = { cash: "Cash", bank_transfer: "Bank", mobile_money: "Mobile money", other: "Other" };
export default async function Receipts({ searchParams }: { searchParams: Promise<{ m?: string; q?: string }> }) {
  const sp = await searchParams, m = /^\d{4}-\d{2}$/.test(sp.m ?? "") ? sp.m! : "", q = (sp.q ?? "").trim().slice(0, 100);
  const [rows, bars] = await Promise.all([
    pool.query(`SELECT p.id, p.receipt_no, p.amount, p.currency, p.paid_on, p.method, p.voided_at, p.snapshot->>'tenant' AS tenant, p.snapshot->>'place' AS place, ${DIR} AS dir ${FROM}
      WHERE ($1 = '' OR to_char(p.paid_on, 'YYYY-MM') = $1) AND ($2 = '' OR strpos(lower(coalesce(p.snapshot->>'tenant', '')), lower($2)) > 0 OR p.receipt_no::text = ltrim(regexp_replace($2, '\\D', '', 'g'), '0'))
      ORDER BY p.paid_on DESC, p.receipt_no DESC LIMIT 500`, [m, q]),
    pool.query(`SELECT to_char(p.paid_on, 'YYYY-MM') AS m, p.currency, ${DIR} AS dir, sum(p.amount) AS total, count(*)::int AS n ${FROM}
      WHERE p.voided_at IS NULL AND p.paid_on >= (date_trunc('month', now() AT TIME ZONE 'Africa/Douala') - interval '11 months')::date GROUP BY 1, 2, 3`)]);
  const thisMonth = today().slice(0, 7), months = Array.from({ length: 12 }, (_, i) => format(subMonths(parseISO(today()), 11 - i), "yyyy-MM"));
  const cur = (["XAF", "NGN"] as Currency[]).filter((c) => bars.rows.some((r) => r.currency === c));
  const get = (c: string, mo: string, dir: string) => bars.rows.find((r) => r.currency === c && r.m === mo && r.dir === dir);
  const groups = new Map<string, typeof rows.rows>();
  rows.rows.forEach((r) => { const k = r.paid_on.slice(0, 7); groups.set(k, [...(groups.get(k) ?? []), r]); });
  return (
    <>
      <Header title="Receipts" subtitle="Money received, month by month."><a href="/export?type=payments" className={ghost}><Download size={18} />Payments CSV</a></Header>
      {cur.map((c) => { const inn = toMinor(String(get(c, thisMonth, "in")?.total ?? 0)), out = toMinor(String(get(c, thisMonth, "out")?.total ?? 0)), max = Math.max(1, ...months.map((mo) => Number(get(c, mo, "in")?.total ?? 0)));
        return (
          <section key={c} className="panel space-y-3"><div className="flex flex-wrap gap-x-6 gap-y-1"><span>Received this month: <b>{money(inn, c)}</b></span>{out > 0 && <span>Paid out: <b>{money(out, c)}</b></span>}{out > 0 && <span>Net: <b>{money(inn - out, c)}</b></span>}<span>Receipts: <b>{(get(c, thisMonth, "in")?.n ?? 0) + (get(c, thisMonth, "out")?.n ?? 0)}</b></span></div>
            <div className="flex h-24 items-end gap-1" aria-label={`Last 12 months in ${c}`}>{months.map((mo) => <Link key={mo} href={`/receipts?m=${mo}`} title={`${format(parseISO(mo + "-01"), "MMM yyyy")}: ${money(toMinor(String(get(c, mo, "in")?.total ?? 0)), c)}`} className="flex h-full flex-1 items-end"><span className={`block w-full rounded-t ${mo === m ? "bg-coral" : "bg-blue"}`} style={{ height: `${Math.max(3, (Number(get(c, mo, "in")?.total ?? 0) / max) * 100)}%` }} /></Link>)}</div>
          </section>); })}
      <form className="flex flex-wrap gap-2"><input name="q" type="search" defaultValue={q} placeholder="Search tenant or receipt number" aria-label="Search" className="field min-w-0 flex-1" /><input name="m" type="month" defaultValue={m} aria-label="Month" className="field !w-auto" /><button className="btn btn-blue">Show</button></form>
      {rows.rows.length === 0 && <Empty title="No receipts found">Try another month or search.</Empty>}
      {[...groups].map(([k, list]) => { const ok = list.filter((r) => !r.voided_at && r.dir === "in");
        return (
          <section key={k} className="space-y-2"><h2 className="font-display text-xl">{format(parseISO(k + "-01"), "MMMM yyyy")}</h2>
            <p className="text-sm text-muted">{(["XAF", "NGN"] as Currency[]).map((c) => { const mine = ok.filter((r) => r.currency === c); return mine.length ? `${money(mine.reduce((s, r) => s + toMinor(r.amount), 0), c)} in ${mine.length} receipts (${Object.entries(how).map(([key, label]) => { const t = mine.filter((r) => r.method === key).reduce((s, r) => s + toMinor(r.amount), 0); return t ? `${label} ${money(t, c)}` : ""; }).filter(Boolean).join(", ")})` : ""; }).filter(Boolean).join(" · ")}</p>
            <ul className="space-y-2">{list.map((r) => <li key={r.id}><Link href={`/receipts/${r.id}`} className={`panel block ${r.voided_at ? "opacity-50" : ""}`}><b>AJC-{String(r.receipt_no).padStart(6, "0")}</b> · {day(r.paid_on)} · {r.tenant}<span className="block text-sm text-muted">{r.place}</span><span className="block">{money(toMinor(r.amount), r.currency)} · {how[r.method]}{r.dir === "out" && " · money out"}{r.voided_at && " · cancelled"}</span></Link></li>)}</ul>
          </section>); })}
    </>
  );
}
