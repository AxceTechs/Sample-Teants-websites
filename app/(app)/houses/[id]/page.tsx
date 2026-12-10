import Link from "next/link";
import { notFound } from "next/navigation";
import { format, parseISO } from "date-fns";
import { Eye, House as HouseIcon, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { Modal } from "@/components/modal";
import { Bar, Header, primary } from "@/components/ui";
import { addUnit, assignTenant, deleteUnit } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { ledger } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
export default async function House({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [h, units, tenants] = await Promise.all([
    pool.query("SELECT nickname, location, address, type, collection_id FROM houses WHERE id=$1", [id]),
    pool.query(`SELECT u.id, u.label, l.start_date, l.rent_amount, l.period_count, l.period_unit, l.currency, t.id AS tenant_id, t.full_name, t.phone
      FROM units u LEFT JOIN leases l ON l.unit_id=u.id AND l.end_date IS NULL
      LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary AND lt.left_on IS NULL
      LEFT JOIN tenants t ON t.id=lt.tenant_id
      WHERE u.house_id=$1 AND u.archived_at IS NULL ORDER BY length(u.label), u.label`, [id]),
    pool.query("SELECT id, full_name FROM tenants ORDER BY full_name")]);
  const late = new Set((await ledger(pool, "WHERE h.id=$1 AND l.end_date IS NULL", [id])).filter((l) => l.since).map((l) => l.unit_id));
  const house = h.rows[0];
  if (!house) notFound();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Douala" });
  return (
    <>
      <Header back={`/collections/${house.collection_id}`} title={house.nickname}>
        <Modal title="Add unit" className={primary} trigger={<><Plus size={18} />Add unit</>}>
          <ActionForm action={addUnit.bind(null, id)}><input name="label" required placeholder="Unit or plot name" aria-label="Unit or plot name" className="field" /><Submit>Add unit</Submit></ActionForm>
        </Modal>
      </Header>
      <p className="flex items-center gap-2 italic text-[#D8C24A]"><HouseIcon size={18} />Location: {house.location}, {house.address}</p>
      <ul className="grid gap-2 md:grid-cols-2">
        {units.rows.map((u) => (
          <li key={u.id}>
            <Modal title={u.label} className="flex w-full items-center gap-3 rounded-2xl bg-[#14161C] p-3 text-left hover:bg-[#0B1626]"
              trigger={<>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.tenant_id ? "/defaults/tenant-default.jpg" : "/defaults/unit-empty.png"} alt="" className="h-12 w-12 rounded-full bg-[#3B2B28] object-cover" />
                <span className="min-w-0 flex-1 break-words font-bold">{u.label}<span className="block text-sm font-normal text-white/70">{u.full_name ?? "Empty"}</span></span>
                {late.has(u.id) && <b className="text-sm text-red-500">Not Paid</b>}<Eye size={20} />
              </>}>
              {u.tenant_id ? <>
                <Bar label="Name" value={u.full_name} />
                <Bar label="Phone" value={u.phone ?? "Not given"} />
                <Bar label="Rent" value={`${money(toMinor(u.rent_amount), u.currency)} every ${u.period_count} ${u.period_unit}(s)`} />
                <Bar label="Start date" value={format(parseISO(u.start_date), "dd MMM yyyy")} />
                <Link href={`/tenants/${u.tenant_id}`} className={primary}>Open full page</Link>
              </> : <>
                <p>This unit is empty. Add a tenant below.</p>
                <ActionForm action={assignTenant.bind(null, u.id)}>
                  <select name="tenant" aria-label="Existing tenant" className="field sm:col-span-2"><option value="">New tenant</option>{tenants.rows.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select>
                  <input name="name" placeholder="New tenant name" aria-label="New tenant name" className="field" />
                  <input name="phone" type="tel" placeholder="Phone" aria-label="Phone" className="field" />
                  <input name="amount" type="number" step="0.01" required placeholder="Rent amount" aria-label="Rent amount" className="field" />
                  <select name="currency" aria-label="Currency" defaultValue={process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? "XAF"} className="field"><option>XAF</option><option>NGN</option></select>
                  <label>Paid every<input name="count" type="number" min={1} max={3650} defaultValue={1} required className="field" /></label>
                  <label>Period<select name="unit" defaultValue="month" className="field"><option value="day">days</option><option value="week">weeks</option><option value="month">months</option><option value="year">years</option></select></label>
                  <label>Start date<input name="start" type="date" defaultValue={today} required className="field" /></label>
                  <label>Track rent from (optional)<input name="track" type="date" className="field" /></label>
                  <Submit>Add tenant</Submit>
                </ActionForm>
                <form action={deleteUnit.bind(null, id, u.id)} className="flex justify-center"><Submit quiet ask={`Delete ${u.label}?`}><Trash2 size={16} />Delete unit</Submit></form>
              </>}
            </Modal>
          </li>
        ))}
      </ul>
    </>
  );
}
