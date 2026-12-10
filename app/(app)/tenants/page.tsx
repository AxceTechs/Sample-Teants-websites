import Link from "next/link";
import { ChevronRight, User } from "lucide-react";
import { Empty, Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
export default async function Tenants({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const { rows } = await pool.query("SELECT id, full_name, phone FROM tenants WHERE $1 = '' OR strpos(lower(full_name), lower($1)) > 0 OR strpos(coalesce(phone, ''), $1) > 0 ORDER BY full_name", [q]);
  return (
    <>
      <Header title="Tenants" subtitle={rows.length ? `${rows.length} on record.` : undefined} />
      <form className="flex gap-2"><input name="q" type="search" defaultValue={q} placeholder="Search name or phone" aria-label="Search tenants" className="field" /><button className="btn btn-blue">Search</button></form>
      {rows.length === 0 && <Empty title={q ? "No match" : "No tenants yet"}>{q ? "Try another name or number." : "Open a house, tap an empty unit and add one."}</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((t) => (
        <li key={t.id}>
          <Link href={`/tenants/${t.id}`} className="flex items-center gap-4 rounded-3xl border border-line/10 bg-surface p-4 transition hover:border-line/30">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-raised"><User size={20} /></span>
            <span className="min-w-0 flex-1 break-words font-bold">{t.full_name}<span className="block text-sm font-normal text-muted">{t.phone || "No phone"}</span></span>
            <ChevronRight size={20} className="shrink-0 text-muted" />
          </Link>
        </li>
      ))}</ul>
    </>
  );
}
