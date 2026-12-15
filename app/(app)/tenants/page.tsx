import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Empty, Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
export default async function Tenants({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const q = String((await searchParams).q ?? "").trim().slice(0, 100);
  const { rows } = await pool.query("SELECT id, full_name, phone, (SELECT extract(epoch FROM updated_at)::bigint FROM tenant_images WHERE tenant_id=tenants.id) AS photo FROM tenants WHERE $1 = '' OR strpos(lower(full_name), lower($1)) > 0 OR strpos(coalesce(phone, ''), $1) > 0 ORDER BY full_name", [q]);
  return (
    <>
      <Header title="Tenants" subtitle={rows.length ? `${rows.length} on record.` : undefined} />
      <form className="flex gap-2"><input name="q" type="search" defaultValue={q} placeholder="Search name or phone" aria-label="Search tenants" className="field" /><button className="btn btn-blue">Search</button></form>
      {rows.length === 0 && <Empty title={q ? "No match" : "No tenants yet"}>{q ? "Try another name or number." : "Open a house, tap an empty unit and add one."}</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">{rows.map((t) => (
        <li key={t.id}>
          <Link href={`/tenants/${t.id}`} className="flex items-stretch overflow-hidden rounded-3xl border border-line/10 bg-surface transition hover:border-line/30">
            <span className="relative block w-24 shrink-0 bg-raised">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={t.photo ? `/images/tenant/${t.id}/1?v=${t.photo}` : "/defaults/tenant-default.jpg"} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
            </span>
            <span className="flex min-w-0 flex-1 items-center gap-2 p-4"><span className="min-w-0 flex-1 break-words font-bold">{t.full_name}<span className="block text-sm font-normal text-muted">{t.phone || "No phone"}</span></span><ChevronRight size={20} className="shrink-0 text-muted" /></span>
          </Link>
        </li>
      ))}</ul>
    </>
  );
}
