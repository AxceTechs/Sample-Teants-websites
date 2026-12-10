import Link from "next/link";
import { notFound } from "next/navigation";
import { format, intervalToDuration, parseISO } from "date-fns";
import { Eye, House as HouseIcon, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { PhotoUpload } from "@/components/photo";
import { Modal } from "@/components/modal";
import { Bar, Header, primary } from "@/components/ui";
import { addUnit, assignTenant, deleteUnit } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { ledger } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
const months = (n: number, unit: string) => unit === "month" ? n : unit === "year" ? 12 * n : (unit === "week" ? 7 * n : n) / 30.4375;
const stay = (from: string, to: string) => {
  if (from > to) return "Not started";
  const d = intervalToDuration({ start: parseISO(from), end: parseISO(to) });
  return `${d.years ?? 0}Y ${d.months ?? 0}M ${d.days ?? 0}D`;
};
export default async function House({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [h, units, tenants] = await Promise.all([
    pool.query("SELECT nickname, location, address, type, collection_id FROM houses WHERE id=$1", [id]),
    pool.query(`SELECT u.id, u.label, l.start_date, l.rent_amount, l.period_count, l.period_unit, l.currency, t.id AS tenant_id, t.full_name, t.phone,
      (SELECT extract(epoch FROM updated_at)::bigint FROM tenant_images WHERE tenant_id=t.id) AS photo
      FROM units u LEFT JOIN leases l ON l.unit_id=u.id AND l.end_date IS NULL
      LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary AND lt.left_on IS NULL
      LEFT JOIN tenants t ON t.id=lt.tenant_id
      WHERE u.house_id=$1 AND u.archived_at IS NULL ORDER BY length(u.label), u.label`, [id]),
    pool.query("SELECT id, full_name FROM tenants ORDER BY full_name")]);
  const active = await ledger(pool, "WHERE h.id=$1 AND l.end_date IS NULL", [id]);
  const late = new Set(active.filter((l) => l.since).map((l) => l.unit_id));
  const until = new Map<string, string | null>(active.map((l) => [l.unit_id, l.until]));
  const photos = (await pool.query("SELECT slot, extract(epoch FROM updated_at)::bigint AS v FROM house_images WHERE house_id=$1", [id])).rows;
  const src = (u: { tenant_id: string; photo: string }) => u.photo ? `/images/tenant/${u.tenant_id}/1?v=${u.photo}` : "/defaults/tenant-default.jpg";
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
      <div className="grid grid-cols-2 gap-3">{[1, 2].map((n) => { const v = photos.find((x) => x.slot === n)?.v; return (
        <div key={n}>
          <div className="blob grid h-32 place-items-center overflow-hidden !rounded-2xl sm:h-48">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={v ? `/images/house/${id}/${n}?v=${v}` : `/defaults/house-default-${n}.png`} alt={`House photo ${n}`} className={v ? "h-full w-full object-cover" : `h-16 ${n === 2 ? "brightness-0 invert" : ""}`} />
          </div>
          <PhotoUpload kind="house" id={id} slot={n} has={!!v} />
        </div>); })}</div>
      <ul className="grid gap-2 md:grid-cols-2">
        {units.rows.map((u) => (
          <li key={u.id}>
            <Modal title={u.tenant_id ? "Summary" : u.label} className="flex w-full items-center gap-3 rounded-2xl bg-[#14161C] p-3 text-left hover:bg-[#0B1626]"
              trigger={<>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.tenant_id ? src(u) : "/defaults/unit-empty.png"} alt="" className="h-12 w-12 rounded-full bg-[#3B2B28] object-cover" />
                <span className="min-w-0 flex-1 break-words font-bold">{u.label}<span className="block text-sm font-normal text-white/70">{u.full_name ?? "Empty"}</span></span>
                {late.has(u.id) && <b className="text-sm text-red-500">Not Paid</b>}<Eye size={20} />
              </>}>
              {u.tenant_id ? <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src(u)} alt={u.full_name} loading="lazy" className="h-64 w-full rounded-lg object-cover object-top" />
                <h3 className="text-lg font-bold">Information on tenant in {u.label}</h3>
                <Bar label="Name:" value={u.full_name} />
                <Bar label="Rent:" value={money(toMinor(u.rent_amount), u.currency)} />
                <Bar label="Start date:" value={format(parseISO(u.start_date), "dd-MM-yyyy")} />
                <Link href={`/tenants/${u.tenant_id}`} className="inline-block rounded-lg bg-gray-200 px-4 py-2 text-black">Edit</Link>
                <h3 className="text-lg font-bold">Information on rent in {u.label}</h3>
                <Bar color="to-[#1FA88A]" label="Rent/month" value={money(Math.round(toMinor(u.rent_amount) / months(u.period_count, u.period_unit)), u.currency)} />
                <Bar color="to-[#1FA88A]" label="Duration of residency" value={stay(u.start_date, today)} />
                <Bar color="to-[#C2255C]" label="Paid until" value={until.get(u.id) ? format(parseISO(until.get(u.id)!), "dd-MM-yyyy") : "Not yet"} />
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
