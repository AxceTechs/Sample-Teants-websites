import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { z } from "zod";
import { Submit } from "@/components/forms";
import { Bar, Header } from "@/components/ui";
import { endLease } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { money, toMinor } from "@/lib/money";
const day = (d: string) => format(parseISO(d), "dd MMM yyyy");
export default async function Tenant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [t, leases] = await Promise.all([
    pool.query("SELECT full_name, phone FROM tenants WHERE id=$1", [id]),
    pool.query(`SELECT l.*, u.label, h.nickname FROM lease_tenants lt JOIN leases l ON l.id=lt.lease_id
      JOIN units u ON u.id=l.unit_id JOIN houses h ON h.id=u.house_id WHERE lt.tenant_id=$1 ORDER BY l.start_date DESC`, [id])]);
  if (!t.rows[0]) notFound();
  return (
    <>
      <Header back="/tenants" title={t.rows[0].full_name} />
      <Bar label="Phone" value={t.rows[0].phone ?? "Not given"} />
      {leases.rows.map((l) => (
        <section key={l.id} className="space-y-2 rounded-2xl bg-[#14161C] p-4">
          <h2 className="font-bold">{l.nickname}, {l.label}</h2>
          <Bar label="Rent" value={`${money(toMinor(l.rent_amount), l.currency)} every ${l.period_count} ${l.period_unit}(s)`} />
          <Bar label="Started" value={day(l.start_date)} />
          {l.end_date ? <Bar label="Ended" value={day(l.end_date)} />
            : <form action={endLease.bind(null, l.id)}><Submit quiet ask="End this lease? The unit becomes empty.">End lease</Submit></form>}
        </section>
      ))}
    </>
  );
}
