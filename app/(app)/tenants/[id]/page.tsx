import { CoTenants } from "@/components/co-tenants";
import { Remove } from "@/components/remove";
import { changeRent, deleteTenant, setOwnerTag, setRentMode } from "@/app/manage";
import Link from "next/link";
import { ChevronRight, Pencil, Receipt } from "lucide-react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { PhotoUpload } from "@/components/photo";
import { editTenant } from "@/app/photos";
import { BlurImage } from "@/components/blur-image";
import { Modal } from "@/components/modal";
import { Bar, Go, Header, ghost } from "@/components/ui";
import { endLease, recordPayment } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { Activity } from "@/components/activity";
import { PaymentAmount } from "@/components/payment-amount";
import { PhoneCopy } from "@/components/phone-copy";
import type { Cur } from "@/lib/phone";
import { day, ledger, statusLine, today } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
import { firstOpenStart, redOn, rentColour, type Charge } from "@/lib/rent";
const labels = { paid: ["Paid", "badge-ok"], ahead: ["Paid ahead", "badge-info"], pending: ["Pending", "badge-warn"], notpaid: ["Not paid", "badge-danger"], notdue: ["Not due yet", ""] };
export default async function Tenant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [t, leases, payments] = await Promise.all([
    pool.query("SELECT full_name, phone, is_owner, email, national_id, occupation, emergency_name, emergency_phone, notes, (SELECT extract(epoch FROM updated_at)::bigint FROM tenant_images WHERE tenant_id=tenants.id) AS photo FROM tenants WHERE id=$1", [id]),
    ledger(pool, "WHERE l.id IN (SELECT lease_id FROM lease_tenants WHERE tenant_id=$1) ORDER BY l.start_date DESC", [id]),
    pool.query("SELECT id, lease_id, amount, currency, paid_on, receipt_no, voided_at FROM payments WHERE lease_id IN (SELECT lease_id FROM lease_tenants WHERE tenant_id=$1) ORDER BY created_at DESC", [id])]);
  if (!t.rows[0]) notFound();
  return (
    <>
      <Header back="/tenants" title={t.rows[0].full_name} />
      <section className="panel flex flex-col items-center gap-3 text-center">
        <BlurImage src={t.rows[0].photo ? `/images/tenant/${id}/1?v=${t.rows[0].photo}` : "/defaults/tenant-default.jpg"} alt={t.rows[0].full_name} className="h-60 w-52 rounded-3xl border-4 border-raised sm:h-72 sm:w-60" />
        <PhotoUpload kind="tenant" id={id} has={!!t.rows[0].photo} />
        <div className="w-full max-w-md space-y-2 pt-2">
          <PhoneCopy phone={t.rows[0].phone} currency={(leases[0]?.currency ?? process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? "XAF") as Cur} />
      {([["Email", "email"], ["ID number", "national_id"], ["Job", "occupation"], ["Emergency contact", "emergency_name"], ["Emergency phone", "emergency_phone"], ["Notes", "notes"]] as const).filter(([, k]) => t.rows[0][k]).map(([l, k]) => <Bar key={k} label={l} value={t.rows[0][k]} />)}
      <ActionForm single action={setOwnerTag.bind(null, id)}><label className="flex items-center gap-3"><input type="checkbox" name="owner" defaultChecked={t.rows[0].is_owner} className="h-5 w-5" />This tenant is the owner. His rent is not counted.</label><Submit>Save</Submit></ActionForm>
          <Modal title="Edit tenant" className={`${ghost} w-full`} trigger={<><Pencil size={16} />Edit tenant</>}>
            <ActionForm action={editTenant.bind(null, id)}><input name="name" required defaultValue={t.rows[0].full_name} aria-label="Name" className="field" /><input name="phone" defaultValue={t.rows[0].phone ?? ""} placeholder="Phone" aria-label="Phone" className="field" /><input name="email" defaultValue={t.rows[0].email ?? ""} placeholder="Email" aria-label="Email" className="field" /><input name="nationalId" defaultValue={t.rows[0].national_id ?? ""} placeholder="ID number" aria-label="ID number" className="field" /><input name="occupation" defaultValue={t.rows[0].occupation ?? ""} placeholder="Job" aria-label="Job" className="field" /><input name="emergencyName" defaultValue={t.rows[0].emergency_name ?? ""} placeholder="Emergency contact name" aria-label="Emergency contact name" className="field" /><input name="emergencyPhone" defaultValue={t.rows[0].emergency_phone ?? ""} placeholder="Emergency contact phone" aria-label="Emergency contact phone" className="field" /><textarea name="notes" defaultValue={t.rows[0].notes ?? ""} placeholder="Notes" aria-label="Notes" className="field py-2 sm:col-span-2" /><Submit>Save changes</Submit></ActionForm>
          </Modal>
        </div>
      </section>
      {leases.map((l) => (
        <section key={l.id} className="panel space-y-4">
          <h2 className="font-display text-3xl leading-tight">{l.nickname}, {l.label}{l.end_date && <span className="ml-2 align-middle text-base text-muted">(ended)</span>}</h2>
          <div className="space-y-2">
            <Bar label="Rent" value={`${money(l.terms.amount, l.currency)} every ${l.period_count} ${l.period_unit}(s)`} />
            {!l.end_date && <ActionForm single action={setRentMode.bind(null, l.id)}><label>Rent for this apartment<select name="mode" defaultValue={l.rent_mode ?? ""} className="field"><option value="">Follow the tenant tag</option><option value="income">Normal: tenant pays us</option><option value="none">Owner uses it: not counted</option><option value="outgoing">We pay rent here</option></select></label><Submit>Save</Submit></ActionForm>}
          {l.mode === "none" && <p className="font-bold">Owner uses it. Rent not counted.</p>}
          {l.mode === "outgoing" && <p className="font-bold">We pay rent here. Payments are money going out.</p>}
          <Bar tone="rose" label="Paid up to" value={l.until ? day(l.until) : "Not yet"} />
          </div>
          {l.since && <p className={`rounded-2xl px-4 py-3 font-bold ${l.colour === "pending" ? "bg-warn/10 text-warn" : "bg-danger/10 text-danger"}`}>{money(l.owed, l.currency)} still owed. {statusLine(l)}</p>}
          {!l.end_date && <Modal title="Change rent" className="btn btn-ghost" trigger="Change rent">
            <p className="text-sm text-muted">Months already paid for keep the old rent. The new rent starts on the date below or later.</p>
            <ActionForm single action={changeRent.bind(null, l.id)}><input name="amount" type="number" step="0.01" required defaultValue={l.terms.amount / 100} aria-label="New rent" className="field" /><label>Starts on<input name="startsOn" type="date" required min={firstOpenStart(l.list) ?? l.start_date} defaultValue={firstOpenStart(l.list) ?? l.start_date} className="field" /></label><Submit>Save rent</Submit></ActionForm>
          </Modal>}
          <CoTenants leaseId={l.id} ended={!!l.end_date} />
          <Modal title="Record payment" className="btn btn-primary btn-go w-full justify-between !pl-6 sm:w-auto sm:gap-6" trigger={<><span>{l.mode === "outgoing" ? "Record payment we made" : "Record payment"}</span><Go /></>}>
            <ActionForm action={recordPayment.bind(null, l.id)}>
              <PaymentAmount terms={l.terms} paid={toMinor(l.paid)} currency={l.currency} today={today()} defaultValue={(l.list.find((c: Charge) => c.paid < c.due)?.due ?? l.terms.amount) / 100} />
              <label>Date money was received<input name="paidOn" type="date" required max={today()} defaultValue={today()} className="field" /></label>
              <input type="hidden" name="paidBy" value={id} />
              <select name="method" aria-label="Method" className="field"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="mobile_money">Mobile money</option><option value="other">Other</option></select>
              <input name="reference" placeholder="Reference" aria-label="Reference" className="field" />
              <textarea name="note" placeholder="Reason or note" aria-label="Reason or note" className="field py-2 sm:col-span-2" />
              <Submit>Save payment</Submit>
            </ActionForm>
          </Modal>
          <ul className="divide-y divide-line/10">{[...(l.list as Charge[])].reverse().map((c) => { const [name, tone] = labels[rentColour(c, today())]; return (
            <li key={c.start} className="flex flex-wrap items-center justify-between gap-2 py-3"><span>{day(c.start)}{c.opening && " · Brought forward"}</span><span className="flex flex-wrap items-center justify-end gap-2 text-right"><span className={`badge ${tone}`}>{name}</span>{c.paid < c.due && <span className="text-sm text-muted">Paid {money(c.paid, l.currency)} of {money(c.due, l.currency)}. Balance {money(c.due - c.paid, l.currency)}.</span>}{rentColour(c, today()) === "pending" && <span className="w-full text-right text-sm text-warn">Due {day(c.start)}. Turns red on {day(redOn(c))}.</span>}{rentColour(c, today()) === "notpaid" && <span className="w-full text-right text-sm text-danger">Not paid since {day(c.start)}.</span>}</span></li>); })}</ul>
          {payments.rows.some((p) => p.lease_id === l.id) && <div className="space-y-2">
            <h3 className="font-display text-2xl">Receipts</h3>
            {payments.rows.filter((p) => p.lease_id === l.id).map((p) => (
              <Link key={p.id} href={`/receipts/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-raised px-4 py-3 transition hover:bg-ink/10">
                <Receipt size={18} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1 break-words text-sm">No. {p.receipt_no}: <b>{money(toMinor(p.amount), p.currency)}</b> on {day(p.paid_on)}</span>
                {p.voided_at && <span className="badge badge-danger">Void</span>}
                <ChevronRight size={16} className="shrink-0 text-muted" />
              </Link>))}
          </div>}
          {!l.end_date && <form action={endLease.bind(null, l.id)} className="flex justify-center"><Submit quiet ask="Mark this tenant as moved out? The unit becomes empty.">Tenant has moved out</Submit></form>}
        </section>
      ))}
      <Remove label="Delete tenant" action={deleteTenant.bind(null, id)} />
      <Activity tenant={id} limit={10} />
    </>
  );
}
