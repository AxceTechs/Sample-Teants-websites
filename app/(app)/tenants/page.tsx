import Link from "next/link";
import { ChevronRight, User } from "lucide-react";
import { Empty, Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
export default async function Tenants() {
  const { rows } = await pool.query("SELECT id, full_name, phone FROM tenants ORDER BY full_name");
  return (
    <>
      <Header title="Tenants" subtitle={rows.length ? `${rows.length} on record.` : undefined} />
      {rows.length === 0 && <Empty title="No tenants yet">Open a house, tap an empty unit and add one.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((t) => (
        <li key={t.id}>
          <Link href={`/tenants/${t.id}`} className="flex items-center gap-4 rounded-3xl border border-line/10 bg-surface p-4 transition hover:border-line/30">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-raised"><User size={20} /></span>
            <span className="min-w-0 flex-1 break-words font-semibold">{t.full_name}<span className="block text-sm font-normal text-muted">{t.phone || "No phone"}</span></span>
            <ChevronRight size={20} className="shrink-0 text-muted" />
          </Link>
        </li>
      ))}</ul>
    </>
  );
}
