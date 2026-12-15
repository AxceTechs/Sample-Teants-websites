import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { Modal } from "@/components/modal";
import { PhoneCopy } from "@/components/phone-copy";
import { UnitType } from "@/components/unit-type";
import { Bar, Empty, Header } from "@/components/ui";
import { editUnit } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { Activity } from "@/components/activity";
import { day, ledger, statusLine, today } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
import { sinceText, rentColour, type Charge } from "@/lib/rent";
const tone = { paid: ["Paid", "badge-ok"], ahead: ["Paid ahead", "badge-info"], pending: ["Pending", "badge-warn"], notpaid: ["Not paid", "badge-danger"], notdue: ["Not due yet", ""] } as const;
export default async function Apartment({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const u = (await pool.query("SELECT u.label, u.unit_type, u.house_id, h.nickname FROM units u JOIN houses h ON h.id=u.house_id WHERE u.id=$1", [id])).rows[0];
  if (!u) notFound();
  const [ls, pays] = await Promise.all([ledger(pool, "WHERE l.unit_id=$1 ORDER BY l.start_date DESC", [id]),
    pool.query("SELECT p.id, p.receipt_no, p.amount, p.currency, p.paid_on, p.voided_at FROM payments p JOIN leases l ON l.id=p.lease_id WHERE l.unit_id=$1 ORDER BY p.paid_on DESC, p.created_at DESC", [id])]);
  const now = ls.find((l) => !l.end_date);
  return (
    <>
      <Header back={`/houses/${u.house_id}`} title={`${u.label}${u.unit_type ? ` · ${u.unit_type}` : ""}`} subtitle={u.nickname}>
        <Modal title="Edit apartment" className="btn btn-ghost" trigger="Edit"><ActionForm single action={editUnit.bind(null, u.house_id, id)}>
          <input name="label" required defaultValue={u.label} aria-label="Apartment name" className="field" /><UnitType defaultValue={u.unit_type ?? ""} /><Submit>Save</Submit></ActionForm></Modal>
      </Header>
      <section className="panel space-y-2"><h2 className="font-display text-xl">At a glance</h2>
        {now ? <>
          <Link href={`/tenants/${now.tenant_id}`} className="block font-bold underline">{now.full_name}</Link>
          <PhoneCopy phone={now.phone} currency={now.currency} />
          {now.mode === "none" ? <p className="font-bold">Owner uses it. Rent not counted.</p> : <>
            <Bar label="Rent" value={`${money(now.terms.amount, now.currency)} every ${now.period_count} ${now.period_unit}(s)`} />
            <Bar label="Paid up to" value={now.until ? day(now.until) : "Not yet"} tone="rose" />
            <Bar label="Paid so far / expected" value={`${money(now.score.paid, now.currency)} / ${money(now.score.expected, now.currency)}`} />
            {statusLine(now) && <p className={now.colour === "notpaid" ? "font-bold text-danger" : "font-bold text-warn"}>{statusLine(now)}</p>}</>}
        </> : <p>Empty. Open the house page to add a tenant.</p>}
      </section>
      <section className="space-y-2"><h2 className="font-display text-xl">Lived here</h2>
        {ls.length === 0 && <Empty title="Nobody yet">No tenant has lived here.</Empty>}
        <ul className="space-y-2">{ls.map((l) => <li key={l.id} className="panel"><Link href={`/tenants/${l.tenant_id}`} className="font-bold underline">{l.full_name}</Link>
          <span className="block text-sm text-muted">{day(l.start_date)} to {l.end_date ? day(l.end_date) : "now"} ({sinceText(l.start_date, l.end_date ?? today())}) · paid {money(toMinor(l.paid), l.currency)}</span></li>)}</ul></section>
      {now && now.mode !== "none" && <section className="space-y-2"><h2 className="font-display text-xl">Rent history</h2>
        <ul className="divide-y divide-line/10">{[...(now.list as Charge[])].reverse().map((c) => { const [w, b] = tone[rentColour(c, today())]; return (
          <li key={c.start} className="flex flex-wrap items-center justify-between gap-2 py-2"><span>{day(c.start)}{c.opening && " · Brought forward"}</span><span className="flex items-center gap-2"><span className={`badge ${b}`}>{w}</span><span className="text-sm text-muted">{money(c.paid, now.currency)} of {money(c.due, now.currency)}</span></span></li>); })}</ul>
        {now.rent_history.length > 0 && <p className="text-sm text-muted">Earlier rent: {now.rent_history.map((h: { until: string; amount: number }) => `${money(toMinor(String(h.amount)), now.currency)} before ${day(h.until)}`).join(", ")}.</p>}</section>}
      <section className="space-y-2"><h2 className="font-display text-xl">Payments</h2>
        {pays.rows.length === 0 ? <p className="text-muted">No payments yet.</p> : pays.rows.map((p) => <Link key={p.id} href={`/receipts/${p.id}`} className={`block underline ${p.voided_at ? "opacity-50" : ""}`}>Receipt {p.receipt_no}: {money(toMinor(p.amount), p.currency)} on {day(p.paid_on)}{p.voided_at && " (cancelled)"}</Link>)}</section>
      <Link href={`/units/${id}`} className="btn btn-blue">Documents</Link>
      <Activity unit={id} limit={10} />
    </>
  );
}
