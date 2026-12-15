"use client";
import { useState } from "react";
import { format, parseISO } from "date-fns";
import { money } from "@/lib/money";
import { charges, type Charge, type Terms } from "@/lib/rent";
/** Amount box with a plain-words message about what the payment will cover. */
export function PaymentAmount({ terms, paid, currency, today, defaultValue }: { terms: Terms; paid: number; currency: "XAF" | "NGN"; today: string; defaultValue: number }) {
  const [v, setV] = useState(String(defaultValue));
  const amt = Math.round(Number(v) * 100) || 0;
  const name = (c: Charge) => c.opening ? "the money brought forward" : terms.unit === "month" && terms.count === 1 ? format(parseISO(c.start), "MMMM") : format(parseISO(c.start), "dd MMM yyyy");
  const join = (cs: Charge[]) => cs.map(name).join(", ");
  let msg = "";
  if (amt > 0) {
    const before = charges(terms, today, paid), after = charges(terms, today, paid + amt);
    const hit = after.filter((c) => c.paid > (before.find((b) => b.start === c.start)?.paid ?? 0));
    const full = hit.filter((c) => c.paid >= c.due), part = hit.filter((c) => c.paid < c.due);
    if (hit.length) msg = `This pays ${[full.length && `${join(full)} fully`, part.length && `part of ${join(part)}`].filter(Boolean).join(" and ")}.${part.length ? ` Balance: ${money(part[part.length - 1].due - part[part.length - 1].paid, currency)}.` : ""}`;
  }
  return (
    <label className="sm:col-span-2">Amount ({currency})
      <input name="amount" type="number" step="0.01" required value={v} onChange={(e) => setV(e.target.value)} className="field" />
      {msg && <span className="mt-1 block text-sm text-accent">{msg}</span>}
    </label>
  );
}
