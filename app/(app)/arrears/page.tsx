import Link from "next/link";
import { Header, primary } from "@/components/ui";
import { pool } from "@/lib/db/client";
import { ledger, overdue } from "@/lib/ledger";
import { money } from "@/lib/money";
export const dynamic = "force-dynamic";
export default async function Arrears() {
  const rows = (await ledger(pool)).filter((l) => l.since).sort((a, b) => a.since!.localeCompare(b.since!));
  return (
    <>
      <Header title="Overdue rent"><a href="/export" className={primary}>Export payments</a></Header>
      {rows.length === 0 && <p>Nothing is overdue.</p>}
      <ul className="space-y-2">{rows.map((l) => (
        <li key={l.id}><Link href={`/tenants/${l.tenant_id}`} className="block rounded-2xl border border-red-500/50 bg-[#14161C] p-4"><b>{l.full_name}</b>, {l.nickname}, {l.label}<span className="block text-red-500">{money(l.owed, l.currency)}. {overdue(l.since!)}</span><span className="text-sm">{l.phone}</span></Link></li>
      ))}</ul>
    </>
  );
}
