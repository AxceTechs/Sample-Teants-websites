import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { PhotoUpload } from "@/components/photo";
import { editTenant } from "@/app/photos";
import { Modal } from "@/components/modal";
import { Bar, Header, primary } from "@/components/ui";
import { endLease, recordPayment } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { day, ledger, overdue, today } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
import { state, type Charge } from "@/lib/rent";
const labels = { paid: ["Paid", "text-green-400"], advance: ["Advance", "text-sky-400"], advance_partial: ["Advance (partial)", "text-sky-400"],
  partial: ["Partial", "text-yellow-400"], unpaid: ["Not Paid", "text-red-500"], upcoming: ["Upcoming", ""] };
export default async function Tenant({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [t, leases, payments] = await Promise.all([
    pool.query("SELECT full_name, phone, (SELECT extract(epoch FROM updated_at)::bigint FROM tenant_images WHERE tenant_id=tenants.id) AS photo FROM tenants WHERE id=$1", [id]),
    ledger(pool, "WHERE lt.tenant_id=$1 ORDER BY l.start_date DESC", [id]),
    pool.query("SELECT id, lease_id, amount, currency, paid_on, receipt_no, voided_at FROM payments WHERE lease_id IN (SELECT lease_id FROM lease_tenants WHERE tenant_id=$1) ORDER BY created_at DESC", [id])]);
  if (!t.rows[0]) notFound();
  return (
    <>
      <Header back="/tenants" title={t.rows[0].full_name} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={t.rows[0].photo ? `/images/tenant/${id}/1?v=${t.rows[0].photo}` : "/defaults/tenant-default.jpg"} alt={t.rows[0].full_name} className="mx-auto h-40 w-40 rounded-full object-cover" />
      <PhotoUpload kind="tenant" id={id} has={!!t.rows[0].photo} />
      <Modal title="Edit tenant" className="rounded-lg bg-gray-200 px-4 py-2 text-black" trigger="Edit">
        <ActionForm action={editTenant.bind(null, id)}><input name="name" required defaultValue={t.rows[0].full_name} aria-label="Name" className="field" /><input name="phone" defaultValue={t.rows[0].phone ?? ""} placeholder="Phone" aria-label="Phone" className="field" /><Submit>Save changes</Submit></ActionForm>
      </Modal>
      <Bar label="Phone" value={t.rows[0].phone ?? "Not given"} />
      {leases.map((l) => (
        <section key={l.id} className="space-y-2 rounded-2xl bg-[#14161C] p-4">
          <h2 className="font-bold">{l.nickname}, {l.label}{l.end_date && " (ended)"}</h2>
          <Bar label="Rent" value={`${money(l.terms.amount, l.currency)} every ${l.period_count} ${l.period_unit}(s)`} />
          <Bar label="Paid until" value={l.until ? day(l.until) : "Not yet"} />
          {l.since && <p className="font-bold text-red-500">{money(l.owed, l.currency)} owed. {overdue(l.since)}</p>}
          <Modal title="Record payment" className={primary} trigger="Record payment">
            <ActionForm action={recordPayment.bind(null, l.id)}>
              <label>Amount ({l.currency})<input name="amount" type="number" step="0.01" required defaultValue={(l.list.find((c: Charge) => c.paid < c.due)?.due ?? l.terms.amount) / 100} className="field" /></label>
              <label>Paid on<input name="paidOn" type="date" required max={today()} defaultValue={today()} className="field" /></label>
              <select name="method" aria-label="Method" className="field"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="mobile_money">Mobile money</option><option value="other">Other</option></select>
              <input name="reference" placeholder="Reference" aria-label="Reference" className="field" />
              <textarea name="note" placeholder="Reason or note" aria-label="Reason or note" className="field py-2 sm:col-span-2" />
              <Submit>Save payment</Submit>
            </ActionForm>
          </Modal>
          <ul>{[...(l.list as Charge[])].reverse().map((c) => { const [name, color] = labels[state(c, today())]; return (
            <li key={c.start} className="flex justify-between gap-2 border-b border-white/10 py-2"><span>{day(c.start)}</span><span className={`text-right ${color}`}>{name}{c.paid < c.due && `, balance ${money(c.due - c.paid, l.currency)}`}</span></li>); })}</ul>
          {payments.rows.filter((p) => p.lease_id === l.id).map((p) => (
            <Link key={p.id} href={`/receipts/${p.id}`} className="block py-1 underline">Receipt {p.receipt_no}: {money(toMinor(p.amount), p.currency)} on {day(p.paid_on)}{p.voided_at && " (void)"}</Link>))}
          {!l.end_date && <form action={endLease.bind(null, l.id)}><Submit quiet ask="End this lease? The unit becomes empty.">End lease</Submit></form>}
        </section>
      ))}
    </>
  );
}
