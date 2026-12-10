import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { Print } from "@/components/print";
import { voidPayment } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { day } from "@/lib/ledger";
import { money, toMinor } from "@/lib/money";
export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const p = (await pool.query("SELECT * FROM payments WHERE id=$1", [id])).rows[0];
  if (!p) notFound();
  const s = p.snapshot;
  return (
    <>
      <article className="space-y-2 rounded-xl bg-white p-6 text-black">
        {s.org.map((o: string) => <p key={o} className="font-bold">{o}</p>)}
        <h1 className="text-2xl font-bold">Receipt AJC-{String(p.receipt_no).padStart(6, "0")}</h1>
        {p.voided_at && <p className="text-4xl font-bold text-red-600">VOID: {p.void_reason}</p>}
        <p>Received from {s.tenant} on {day(p.paid_on)}</p>
        <p>{s.place}</p>
        <p className="text-xl font-bold">{money(toMinor(p.amount), p.currency)} ({p.method.replace("_", " ")}) {p.reference}</p>
        {p.note && <p>Note: {p.note}</p>}
        <ul className="border-y py-2">{s.lines.map((x: { start: string; end: string; applied: number; balance: number }) => (
          <li key={x.start}>Rent {day(x.start)} to {day(x.end)}: {money(x.applied, p.currency)}, balance {money(x.balance, p.currency)}</li>))}</ul>
        <p>Outstanding: {money(s.owed, p.currency)}. Credit: {money(s.credit, p.currency)}. Paid until: {s.until ? day(s.until) : "not yet"}</p>
        <p>Received by {p.created_by}, {p.created_at.toLocaleString("en-GB", { timeZone: "Africa/Douala" })}</p>
      </article>
      <Print />
      {!p.voided_at && <div className="print:hidden"><ActionForm action={voidPayment.bind(null, id)}><input name="reason" required placeholder="Reason for voiding" aria-label="Reason for voiding" className="field" /><Submit quiet ask="Void this payment?">Void payment</Submit></ActionForm></div>}
    </>
  );
}
