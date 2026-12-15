import { Remove } from "@/components/remove";
import { deleteHouse } from "@/app/manage";
import Link from "next/link";
import { notFound } from "next/navigation";
import { format, intervalToDuration, parseISO } from "date-fns";
import { ChevronRight, MapPin, Plus, Trash2 } from "lucide-react";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { PhotoUpload } from "@/components/photo";
import { BlurImage } from "@/components/blur-image";
import { Modal } from "@/components/modal";
import { Bar, Empty, Go, Hero, ghost, primary, rowCard } from "@/components/ui";
import { addUnit, assignTenant, deleteUnit, editHouse, editUnit } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { Activity } from "@/components/activity";
import { UnitType } from "@/components/unit-type";
import { Legend, ProgressBar, StatusBar, Summary } from "@/components/charts";
import { tally, type Kind } from "@/lib/stats";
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
    pool.query("SELECT nickname, location, address, type, collection_id, (SELECT currency FROM collections c WHERE c.id=collection_id) AS currency FROM houses WHERE id=$1", [id]),
    pool.query(`SELECT u.id, u.label, u.unit_type, l.start_date, l.rent_amount, l.period_count, l.period_unit, l.currency, t.id AS tenant_id, t.full_name, t.phone,
      (SELECT extract(epoch FROM updated_at)::bigint FROM tenant_images WHERE tenant_id=t.id) AS photo
      FROM units u LEFT JOIN leases l ON l.unit_id=u.id AND l.end_date IS NULL
      LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary AND lt.left_on IS NULL
      LEFT JOIN tenants t ON t.id=lt.tenant_id
      WHERE u.house_id=$1 AND u.archived_at IS NULL ORDER BY length(u.label), u.label`, [id]),
    pool.query("SELECT id, full_name FROM tenants ORDER BY full_name")]);
  const active = await ledger(pool, "WHERE h.id=$1 AND l.end_date IS NULL", [id]);
  const colour = new Map(active.map((l) => [l.unit_id, l.colour]));
  const byUnit = new Map(active.map((l) => [l.unit_id, l]));
  const segs = units.rows.map((u) => ({ c: (colour.get(u.id) ?? "empty") as Kind, out: byUnit.get(u.id)?.mode === "outgoing" }));
  const late = new Set(active.filter((l) => l.since).map((l) => l.unit_id));
  const until = new Map<string, string | null>(active.map((l) => [l.unit_id, l.until]));
  const photos = (await pool.query("SELECT slot, extract(epoch FROM updated_at)::bigint AS v FROM house_images WHERE house_id=$1", [id])).rows;
  const src = (u: { tenant_id: string; photo: string }) => u.photo ? `/images/tenant/${u.tenant_id}/1?v=${u.photo}` : "/defaults/tenant-default.jpg";
  const house = h.rows[0];
  if (!house) notFound();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Douala" });
  const occupied = units.rows.filter((u) => u.tenant_id).length;
  return (
    <>
      <Hero back={`/collections/${house.collection_id}`} title={house.nickname}
        subtitle={<span className="flex items-start gap-2"><MapPin size={18} className="mt-0.5 shrink-0 text-accent" /><span className="min-w-0 break-words">{house.location}, {house.address}</span></span>}>
        <Modal title="Add unit" className={primary} trigger={<><Plus size={18} />Add unit</>}>
          <ActionForm single action={addUnit.bind(null, id)}><input name="label" required defaultValue={""} placeholder="Apartment name" aria-label="Apartment name" className="field" /><UnitType defaultValue={""} /><Submit>Add unit</Submit></ActionForm>
        </Modal>
        <Modal title="Edit house" className={ghost} trigger="Edit house">
          <ActionForm single action={editHouse.bind(null, id)}>{(["nickname", "location", "address"] as const).map((k) => <input key={k} name={k} required defaultValue={house[k]} aria-label={k} className="field capitalize" />)}<Submit>Save house</Submit></ActionForm>
        </Modal>
      </Hero>
      <div className="panel space-y-2"><StatusBar segs={segs} /><Summary t={tally(segs)} /><Legend /></div>
      <datalist id="unit-types">{["Studio", "1 bedroom", "2 bedrooms", "3 bedrooms", "Shop", "Office", "Plot"].map((x) => <option key={x} value={x} />)}</datalist>
      <div className="grid gap-6 px-2 py-2 sm:grid-cols-3">
        {[
          { sphere: "sphere-blue", value: units.rows.length, title: "Units", text: "Apartments or plots in this house." },
          { sphere: "sphere-white", value: occupied, title: "Occupied", text: `${units.rows.length - occupied} empty and ready for a tenant.` },
          { sphere: "sphere-coral", value: late.size, title: "Unpaid rent", text: late.size ? "Apartments with unpaid rent." : "Every tenant is paid up." },
        ].map((f) => (
          <div key={f.title} className="flex items-start gap-4">
            <span className={`sphere ${f.sphere} grid h-14 w-14 shrink-0 place-items-center font-display text-xl`}>{f.value}</span>
            <div className="min-w-0"><p className="font-display text-xl">{f.title}</p><p className="text-sm text-muted">{f.text}</p></div>
          </div>))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <section className="space-y-4 rounded-[2rem] border border-line/10 bg-tint p-5 sm:p-6 lg:col-span-2">
          <div><h2 className="font-display text-2xl">Photos</h2><p className="text-sm text-muted">Show the house to anyone who opens this page.</p></div>
          <div className="grid grid-cols-2 gap-3 sm:gap-4">{[1, 2].map((n) => { const v = photos.find((x) => x.slot === n)?.v; return (
            <div key={n}>
              {v ? <BlurImage src={`/images/house/${id}/${n}?v=${v}`} alt={`House photo ${n}`} className="h-36 rounded-3xl bg-surface sm:h-56" /> : (
                <div className="grid h-36 place-items-center overflow-hidden rounded-3xl bg-surface sm:h-56">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/defaults/house-default-${n}.png`} alt={`House photo ${n}`} className={`h-16 ${n === 2 ? "brightness-0 invert light:invert-0" : "light:brightness-0"}`} />
                </div>)}
              <PhotoUpload kind="house" id={id} slot={n} has={!!v} />
            </div>); })}</div>
        </section>
        <aside className="space-y-4 rounded-[2rem] bg-blue p-6 text-white lg:row-span-2">
          <h2 className="font-display text-2xl">About this house</h2>
          <dl className="space-y-3 text-sm">
            <div><dt className="text-white/70">Location</dt><dd className="break-words font-bold">{house.location}</dd></div>
            <div><dt className="text-white/70">Address</dt><dd className="break-words font-bold">{house.address}</dd></div>
            <div><dt className="text-white/70">Type</dt><dd className="font-bold capitalize">{house.type}</dd></div>
          </dl>
          <Link href={`/collections/${house.collection_id}`} className="btn w-full bg-white/20 text-white hover:bg-white/30">All houses in this collection</Link>
        </aside>
        <section className="space-y-3 rounded-[2rem] bg-navy p-6 text-navy-ink lg:col-span-2">
          <h2 className="font-display text-2xl">Rent status</h2>
          <p className="text-navy-ink/80">{occupied === 0 ? "No tenants yet. Open an empty unit to add one." : late.size ? `${late.size} of ${occupied} occupied ${occupied === 1 ? "unit is" : "units are"} overdue.` : "All occupied units are up to date."}</p>
          <Link href="/arrears" className="btn btn-blue">See overdue rent</Link>
        </section>
      </div>
      <div className="pt-4 text-center"><h2 className="font-display text-3xl">Units</h2><p className="text-muted">Tap a unit to see the tenant and rent.</p></div>
      {units.rows.length === 0 && <Empty title="No units yet">Tap Add unit to create the first one.</Empty>}
      <ul className="grid gap-3 md:grid-cols-2">
        {units.rows.map((u) => (
          <li key={u.id}>
            <Modal title={u.tenant_id ? "Summary" : u.label} className={rowCard}
              trigger={<>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u.tenant_id ? src(u) : "/defaults/unit-empty.png"} alt="" className="h-12 w-12 shrink-0 rounded-full bg-raised object-cover" />
                <span className="min-w-0 flex-1 break-words font-bold">{u.label}<span className="block text-sm font-normal text-muted">{[u.unit_type, u.full_name ?? "No tenant"].filter(Boolean).join(" · ")}{(() => { const l = byUnit.get(u.id); return l && l.mode === "income" ? <span className="mt-1 block"><span className="block text-xs">{money(l.score.paid, l.currency)} / {money(l.score.expected, l.currency)}{l.score.ahead > 0 && ` + ${money(l.score.ahead, l.currency)} ahead`}</span><ProgressBar paid={l.score.paid} expected={l.score.expected} c={l.colour as Kind} /></span> : null; })()}</span></span>
                {colour.get(u.id) === "owner" ? <span className="badge badge-owner">Owner uses it</span> : late.has(u.id) ? <span className={`badge ${colour.get(u.id) === "pending" ? "badge-warn" : "badge-danger"}`}>{colour.get(u.id) === "pending" ? "Pending" : "Not paid"}</span> : u.tenant_id ? <span className="badge badge-ok">Up to date</span> : <span className="badge">Empty</span>}
                <ChevronRight size={18} className="shrink-0 text-muted" />
              </>}>
              <Link href={`/units/${u.id}`} className="btn btn-blue">Documents</Link>
              <Modal title="Edit apartment" className={ghost} trigger="Edit apartment name and type">
                <ActionForm single action={editUnit.bind(null, id, u.id)}><input name="label" required defaultValue={u.label} placeholder="Apartment name" aria-label="Apartment name" className="field" /><UnitType defaultValue={u.unit_type ?? ""} /><Submit>Save apartment</Submit></ActionForm>
              </Modal>
              {u.tenant_id ? <>
                <BlurImage src={src(u)} alt={u.full_name} className="h-64 w-full rounded-3xl" />
                <h3 className="font-display text-2xl">Tenant in {u.label}</h3>
                <div className="space-y-2">
                  <Bar label="Name" value={u.full_name} />
                  <Bar label="Rent" value={money(toMinor(u.rent_amount), u.currency)} />
                  <Bar label="Start date" value={format(parseISO(u.start_date), "dd-MM-yyyy")} />
                </div>
                <Link href={`/tenants/${u.tenant_id}`} className={ghost}>Edit tenant</Link>
                <h3 className="font-display text-2xl">Rent in {u.label}</h3>
                <div className="space-y-2">
                  <Bar tone="green" label="Rent per month" value={money(Math.round(toMinor(u.rent_amount) / months(u.period_count, u.period_unit)), u.currency)} />
                  <Bar tone="green" label="Time in residence" value={stay(u.start_date, today)} />
                  <Bar tone="rose" label="Paid up to" value={until.get(u.id) ? format(parseISO(until.get(u.id)!), "dd-MM-yyyy") : "Not yet"} />
                </div>
                <Link href={`/tenants/${u.tenant_id}`} className="btn btn-primary btn-go w-full justify-between !pl-6"><span>Open full page</span><Go /></Link>
              </> : <>
                <p className="text-muted">This unit is empty. Add a tenant below.</p>
                <ActionForm action={assignTenant.bind(null, u.id)}>
                  <select name="tenant" aria-label="Existing tenant" className="field sm:col-span-2"><option value="">New tenant</option>{tenants.rows.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select>
                  <input name="name" placeholder="New tenant name" aria-label="New tenant name" className="field" />
                  <input name="phone" type="tel" placeholder="Phone" aria-label="Phone" className="field" />
                  <input name="amount" type="number" step="0.01" required placeholder="Rent amount" aria-label="Rent amount" className="field" />
                  <select name="currency" aria-label="Currency" defaultValue={house.currency} className="field"><option>XAF</option><option>NGN</option></select>
                  <label>Paid every<input name="count" type="number" min={1} max={3650} defaultValue={1} required className="field" /></label>
                  <label>Period<select name="unit" defaultValue="month" className="field"><option value="day">days</option><option value="week">weeks</option><option value="month">months</option><option value="year">years</option></select></label>
                  <label>Start date<input name="start" type="date" defaultValue={today} required className="field" /></label>
                  <label>Start counting rent from (optional)<input name="track" type="date" className="field" /></label>
                  <label>Money still owed from before (optional)<input name="opening" type="number" step="0.01" min="0" defaultValue={0} className="field" /></label>
                  <label>Deposit (security money, optional)<input name="deposit" type="number" step="0.01" min="0" defaultValue={0} className="field" /></label>
                  <Submit>Add tenant</Submit>
                </ActionForm>
                <form action={deleteUnit.bind(null, id, u.id)} className="flex justify-center"><Submit quiet ask={`Delete ${u.label}? Files in its safe may be lost.`}><Trash2 size={16} />Delete unit</Submit></form>
              </>}
            </Modal>
          </li>
        ))}
      </ul>
      <Remove label="Delete house" action={deleteHouse.bind(null, id)} />
      <Activity house={id} limit={10} />
    </>
  );
}
