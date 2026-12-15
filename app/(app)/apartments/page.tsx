import Link from "next/link";
import { ChevronDown, FolderOpen } from "lucide-react";
import { Chips, Overview } from "@/components/charts";
import { Empty, Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { money } from "@/lib/money";
import { load, tally, type Kind, type Seg } from "@/lib/stats";
export const dynamic = "force-dynamic";
const words: Record<Kind, [string, string]> = { paid: ["Paid", "badge-ok"], pending: ["Pending", "badge-warn"], notpaid: ["Not paid", "badge-danger"], owner: ["Owner uses it", "badge-owner"], empty: ["Empty", ""] };
const worst: Kind[] = ["notpaid", "pending", "paid", "owner", "empty"];
type Row = { id: string; label: string; unit_type: string | null; hid: string; house: string; cid: string; collection: string; seg: Seg };
export default async function Apartments({ searchParams }: { searchParams: Promise<{ q?: string; c?: string }> }) {
  const sp = await searchParams, q = (sp.q ?? "").trim().toLowerCase().slice(0, 100), f = sp.c ?? "";
  const [info, { segs }] = await Promise.all([pool.query("SELECT u.id, u.label, u.unit_type, h.id AS hid, h.nickname AS house, c.id AS cid, c.name AS collection FROM units u JOIN houses h ON h.id=u.house_id JOIN collections c ON c.id=h.collection_id WHERE u.archived_at IS NULL ORDER BY c.name, h.nickname"), load()]);
  const by = new Map(segs.map((s) => [s.unit, s]));
  const rows = (info.rows as Omit<Row, "seg">[]).map((u) => ({ ...u, seg: by.get(u.id)! })).filter((r) => r.seg && (!f || r.seg.c === f) && (!q || [r.label, r.house, r.seg.lease?.full_name ?? ""].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => worst.indexOf(a.seg.c) - worst.indexOf(b.seg.c) || a.label.localeCompare(b.label, undefined, { numeric: true }));
  const groups = new Map<string, { name: string; houses: Map<string, { name: string; rows: Row[] }> }>();
  for (const r of rows) {
    const g = groups.get(r.cid) ?? { name: r.collection, houses: new Map() }; groups.set(r.cid, g);
    const h = g.houses.get(r.hid) ?? { name: r.house, rows: [] }; g.houses.set(r.hid, h); h.rows.push(r);
  }
  return (
    <>
      <Header title="Apartments" subtitle="Every apartment, grouped by collection and house." />
      <form className="flex flex-wrap gap-2"><input name="q" type="search" defaultValue={q} placeholder="Search apartment, house or tenant" aria-label="Search" className="field min-w-0 flex-1" />
        <select name="c" defaultValue={f} aria-label="Colour" className="field !w-auto"><option value="">All</option>{worst.map((k) => <option key={k} value={k}>{words[k][0]}</option>)}</select><button className="btn btn-blue">Search</button></form>
      <div className="panel"><Overview t={tally(rows.map((r) => r.seg))} /></div>
      {rows.length === 0 && <Empty title="No apartments found">Try another search.</Empty>}
      <div className="space-y-4">{[...groups].map(([cid, g]) => { const all = [...g.houses.values()].flatMap((h) => h.rows), t = tally(all.map((r) => r.seg)); return (
        <details key={cid} open className="group rounded-[2rem] border border-line/15 bg-tint">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
            <FolderOpen size={22} /><b className="font-display text-xl">{g.name}</b><span className="text-sm text-muted">{g.houses.size} {g.houses.size === 1 ? "house" : "houses"} · {t.lived}/{t.total} lived in</span>
            <span className="ml-auto flex items-center gap-3"><span className="hidden sm:block"><Chips t={t} /></span><ChevronDown size={20} className="transition group-open:rotate-180" /></span>
          </summary>
          <div className="grid gap-3 p-4 pt-0 lg:grid-cols-2">{[...g.houses].map(([hid, h], i) => (
            <section key={hid} className={`rounded-3xl border p-4 ${i % 2 ? "border-coral/30 bg-coral/10" : "border-blue/30 bg-blue/10"}`}>
              <Link href={`/houses/${hid}`} className="mb-2 block font-display text-lg underline-offset-4 hover:underline">{h.name}</Link>
              <ul className="space-y-1">{h.rows.map((r) => { const l = r.seg.lease; return (
                <li key={r.id}><Link href={`/apartments/${r.id}`} className="flex items-center gap-2 rounded-xl px-2 py-2 transition hover:bg-line/10">
                  <span className="min-w-0 flex-1 break-words"><b>{r.label}{r.unit_type && ` · ${r.unit_type}`}</b><span className="block text-sm text-muted">{l?.full_name ?? "No tenant"}{l && l.mode === "income" && ` · ${money(l.score.paid, l.currency)} / ${money(l.score.expected, l.currency)}`}</span></span>
                  <span className={`badge shrink-0 ${words[r.seg.c][1]}`}>{words[r.seg.c][0]}</span></Link></li>); })}</ul>
            </section>))}</div>
        </details>); })}</div>
    </>
  );
}
