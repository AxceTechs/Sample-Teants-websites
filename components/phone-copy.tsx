"use client";
import { useState } from "react";
import { Check, Copy, Phone } from "lucide-react";
import { showPhone, type Cur } from "@/lib/phone";
export function PhoneCopy({ phone, currency }: { phone: string | null; currency: Cur }) {
  const [done, setDone] = useState(false);
  if (!phone) return <p className="text-sm text-muted">Phone not given</p>;
  const full = showPhone(phone, currency);
  async function copy() {
    try { await navigator.clipboard.writeText(full); } catch {
      const box = document.createElement("textarea"); box.value = full; document.body.append(box); box.select(); document.execCommand("copy"); box.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 2000);
  }
  return (
    <p className="flex flex-wrap items-center gap-3"><Phone size={18} /><span className="font-bold">{full}</span>
      <button type="button" onClick={copy} className="btn btn-ghost !min-h-9 !px-3 text-sm">{done ? <><Check size={16} />Copied</> : <><Copy size={16} />Copy number</>}</button></p>
  );
}
