import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export async function GET() {
  await requireSession();
  const { rows, fields } = await pool.query("SELECT receipt_no, paid_on, snapshot->>'tenant' AS tenant, snapshot->>'place' AS place, amount, currency, method, reference, note, voided_at IS NOT NULL AS voided, void_reason, created_by AS recorded_by FROM payments ORDER BY receipt_no");
  const keys = fields.map((f) => f.name);
  const csv = "\uFEFF" + [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="ajc-payments.csv"', "Cache-Control": "no-store" } });
}
