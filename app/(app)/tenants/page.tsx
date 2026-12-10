import Link from "next/link";
import { Eye, User } from "lucide-react";
import { Header } from "@/components/ui";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
export default async function Tenants() {
  const { rows } = await pool.query("SELECT id, full_name, phone FROM tenants ORDER BY full_name");
  return (
    <>
      <Header title="Tenants" />
      {rows.length === 0 && <p>No tenants yet. Open a house, tap an empty unit and add one.</p>}
      <ul className="grid gap-2 md:grid-cols-2">{rows.map((t) => (
        <li key={t.id}><Link href={`/tenants/${t.id}`} className="flex items-center gap-3 rounded-2xl bg-[#14161C] p-4"><User /><span className="min-w-0 flex-1 break-words">{t.full_name}<span className="block text-sm text-white/70">{t.phone}</span></span><Eye size={20} /></Link></li>
      ))}</ul>
    </>
  );
}
