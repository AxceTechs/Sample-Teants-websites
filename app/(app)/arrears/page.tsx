import Link from "next/link";
import { Download, Phone } from "lucide-react";
import { Empty, Header, ghost } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { ledger, overdue } from "@/lib/ledger";
import { money } from "@/lib/money";
export const dynamic = "force-dynamic";
export default async function Arrears() {
  const rows = (await ledger(pool)).filter((l) => l.since).sort((a, b) => a.since!.localeCompare(b.since!));
  return (
    <>
      <Header title="Overdue rent" subtitle={rows.length ? `${rows.length} ${rows.length === 1 ? "lease is" : "leases are"} behind on rent.` : undefined}>
        <a href="/export" className={ghost}><Download size={18} />Export payments</a>
      </Header>
      {rows.length === 0 && <Empty title="Nothing is overdue">Every active lease is paid up.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((l) => (
        <li key={l.id}>
          <Link href={`/tenants/${l.tenant_id}`} className="block h-full space-y-2 rounded-[2rem] border border-danger/40 bg-surface p-5 transition hover:border-danger">
            <span className="block break-words font-display text-2xl leading-tight">{l.full_name}</span>
            <span className="block text-sm text-muted">{l.nickname}, {l.label}</span>
            <span className="block text-lg font-semibold text-danger">{money(l.owed, l.currency)}</span>
            <span className="block text-sm text-danger">{overdue(l.since!)}</span>
            {l.phone && <span className="flex items-center gap-2 text-sm text-muted"><Phone size={14} />{l.phone}</span>}
          </Link>
        </li>
      ))}</ul>
    </>
  );
}
