import Link from "next/link";
import { Download, Phone } from "lucide-react";
import { Empty, Header, ghost } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { ledger, statusLine } from "@/lib/ledger";
import { money } from "@/lib/money";
export const dynamic = "force-dynamic";
export default async function Arrears({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const we = (await searchParams).tab === "we";
  const rows = (await ledger(pool)).filter((l) => l.since && (l.mode === "outgoing") === we).sort((a, b) => a.since!.localeCompare(b.since!));
  return (
    <>
      <Header title="Unpaid rent" subtitle={rows.length ? `${rows.length} ${rows.length === 1 ? "apartment has" : "apartments have"} unpaid rent.` : undefined}>
        <div className="flex flex-wrap gap-2">{["arrears", "rentdue", "payments", "tenants", "apartments"].map((t) => <a key={t} href={`/export?type=${t}`} className={ghost}><Download size={18} />{({ arrears: "Unpaid rent", rentdue: "Rent due, month by month", payments: "Payments", tenants: "Tenants", apartments: "Apartments" } as Record<string, string>)[t]} CSV</a>)}</div>
      </Header>
      <div className="flex gap-2"><a href="/arrears" className={`btn ${we ? "btn-ghost" : "btn-blue"}`}>Owed to us</a><a href="/arrears?tab=we" className={`btn ${we ? "btn-blue" : "btn-ghost"}`}>We owe</a></div>
      {rows.length === 0 && <Empty title="Nothing is overdue">Every active lease is paid up.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((l) => (
        <li key={l.id}>
          <Link href={`/tenants/${l.tenant_id}`} className="block h-full space-y-2 rounded-[2rem] border border-danger/40 bg-surface p-5 transition hover:border-danger">
            <span className="block break-words font-display text-2xl leading-tight">{l.full_name}</span>
            <span className="block text-sm text-muted">{l.nickname}, {l.label}</span>
            <span className="block text-lg font-bold text-danger">{money(l.owed, l.currency)}</span>
            <span className={`block text-sm ${l.colour === "pending" ? "text-warn" : "text-danger"}`}>{statusLine(l)}</span>
            {l.phone && <span className="flex items-center gap-2 text-sm text-muted"><Phone size={14} />{l.phone}</span>}
          </Link>
        </li>
      ))}</ul>
    </>
  );
}
