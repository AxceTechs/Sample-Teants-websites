import Link from "next/link";
import { Legend, ProgressBar, StatusBar, Summary } from "@/components/charts";
import { Empty, Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { money } from "@/lib/money";
import { load, tally, type Kind } from "@/lib/stats";
export const dynamic = "force-dynamic";
const words: Record<Kind, [string, string]> = { paid: ["Paid", "badge-ok"], pending: ["Pending", "badge-warn"], notpaid: ["Not paid", "badge-danger"], owner: ["Owner uses it", "badge-owner"], empty: ["Empty", ""] };
const worst: Kind[] = ["notpaid", "pending", "paid", "owner", "empty"];
export default async function Apartments({ searchParams }: { searchParams: Promise<{ q?: string; c?: string; page?: string }> }) {
  const sp = await searchParams, q = (sp.q ?? "").trim().toLowerCase().slice(0, 100), f = sp.c ?? "", page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const [info, { segs }] = await Promise.all([pool.query("SELECT u.id, u.label, u.unit_type, h.nickname FROM units u JOIN houses h ON h.id=u.house_id WHERE u.archived_at IS NULL"), load()]);
  const by = new Map(segs.map((s) => [s.unit, s]));
  const rows = (info.rows as { id: string; label: string; unit_type: string | null; nickname: string }[]).map((u) => ({ ...u, seg: by.get(u.id)! })).filter((r) => r.seg && (!f || r.seg.c === f) && (!q || [r.label, r.nickname, r.seg.lease?.full_name ?? ""].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => worst.indexOf(a.seg.c) - worst.indexOf(b.seg.c) || a.nickname.localeCompare(b.nickname) || a.label.localeCompare(b.label, undefined, { numeric: true }));
  const shown = rows.slice((page - 1) * 25, page * 25), link = (p: number) => `/apartments?q=${encodeURIComponent(q)}&c=${f}&page=${p}`;
  return (
    <>
      <Header title="Apartments" subtitle="Every apartment in every house." />
      <form className="flex flex-wrap gap-2"><input name="q" type="search" defaultValue={q} placeholder="Search apartment, house or tenant" aria-label="Search" className="field min-w-0 flex-1" />
        <select name="c" defaultValue={f} aria-label="Colour" className="field !w-auto"><option value="">All</option>{worst.map((k) => <option key={k} value={k}>{words[k][0]}</option>)}</select><button className="btn btn-blue">Search</button></form>
      <div className="panel space-y-2"><StatusBar segs={rows.map((r) => r.seg)} /><Summary t={tally(rows.map((r) => r.seg))} /><Legend /></div>
      {rows.length === 0 && <Empty title="No apartments found">Try another search.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{shown.map((r) => { const l = r.seg.lease; return (
        <li key={r.id}><Link href={`/apartments/${r.id}`} className="panel block h-full space-y-1 transition hover:border-line/30">
          <span className="flex items-start justify-between gap-2"><b className="min-w-0 break-words">{r.label}{r.unit_type && ` · ${r.unit_type}`}<span className="block text-sm font-normal text-muted">{r.nickname}</span></b><span className={`badge ${words[r.seg.c][1]}`}>{words[r.seg.c][0]}</span></span>
          <span className="block">{l?.full_name ?? "No tenant"}</span>
          {l && l.mode === "income" && <><span className="block text-xs">{money(l.score.paid, l.currency)} / {money(l.score.expected, l.currency)}{l.score.ahead > 0 && ` + ${money(l.score.ahead, l.currency)} ahead`}</span><ProgressBar paid={l.score.paid} expected={l.score.expected} c={r.seg.c} /></>}
        </Link></li>); })}</ul>
      <div className="flex justify-between">{page > 1 ? <Link href={link(page - 1)} className="btn btn-ghost">Previous</Link> : <span />}{rows.length > page * 25 && <Link href={link(page + 1)} className="btn btn-ghost">Next</Link>}</div>
    </>
  );
}
