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
    <div className="mx-auto max-w-2xl space-y-5">
      {/* The receipt is paper: always white with black text, in both themes and when printed. */}
      <article className="space-y-3 rounded-[2rem] bg-white p-6 text-black shadow-lift sm:p-10 print:rounded-none print:p-0 print:shadow-none">
        <div className="border-b border-black/15 pb-4">{s.org.map((o: string, i: number) => <p key={o} className={i === 0 ? "font-display text-2xl" : "text-sm text-black/70"}>{o}</p>)}</div>
        <h1 className="font-display text-3xl sm:text-4xl">{s.mode === "outgoing" ? "Payment record" : "Receipt"} AJC-{String(p.receipt_no).padStart(6, "0")}</h1>
        {p.voided_at && <p className="rounded-2xl border-2 border-red-600 p-3 text-xl font-bold text-red-600">CANCELLED: {p.void_reason}</p>}
        <p>Received from <b>{s.tenant}</b> on {day(p.paid_on)}</p>
        <p className="text-black/70">{s.place}</p>
        <p className="font-display text-4xl">{money(toMinor(p.amount), p.currency)}</p>
        <p className="text-sm capitalize text-black/70">{p.method.replace("_", " ")} {p.reference}</p>
        {p.note && <p>Note: {p.note}</p>}
        <ul className="space-y-1 border-y border-black/15 py-3 text-sm">{s.lines.map((x: { start: string; end: string; applied: number; balance: number }) => (
          <li key={x.start}>Rent {day(x.start)} to {day(x.end)}: {money(x.applied, p.currency)}, balance {money(x.balance, p.currency)}</li>))}</ul>
        <p className="text-sm">Money still owed: {money(s.owed, p.currency)}. Extra money paid: {money(s.credit, p.currency)}. Paid up to: {s.until ? day(s.until) : "not yet"}</p>
        <p className="text-xs text-black/60">Received by {p.created_by}, {p.created_at.toLocaleString("en-GB", { timeZone: "Africa/Douala" })}</p>
      </article>
      <div className="flex justify-center print:hidden"><Print /></div>
      {!p.voided_at && <div className="panel print:hidden"><ActionForm single action={voidPayment.bind(null, id)}><input name="reason" required placeholder="Reason for cancelling" aria-label="Reason for cancelling" className="field" /><Submit quiet ask="Cancel this payment?">Cancel this payment</Submit></ActionForm></div>}
    </div>
  );
}
