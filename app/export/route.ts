import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { ledger } from "@/lib/ledger";
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
const queries: Record<string, string> = {
  payments: "SELECT receipt_no, paid_on, snapshot->>'tenant' AS tenant, snapshot->>'place' AS place, amount, currency, method, reference, note, voided_at IS NOT NULL AS voided, void_reason, created_by AS recorded_by, (SELECT CASE WHEN COALESCE(l.rent_mode, CASE WHEN t.is_owner THEN 'none' ELSE 'income' END)='outgoing' THEN 'out' ELSE 'in' END FROM leases l LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id WHERE l.id=payments.lease_id LIMIT 1) AS direction FROM payments ORDER BY receipt_no",
  tenants: "SELECT full_name, phone, created_by FROM tenants ORDER BY full_name",
  apartments: "SELECT c.name AS collection, h.nickname AS house, h.location, u.label AS apartment, u.unit_type, CASE WHEN l.id IS NULL THEN 'empty' ELSE 'occupied' END AS status, l.rent_amount, l.currency FROM units u JOIN houses h ON h.id=u.house_id JOIN collections c ON c.id=h.collection_id LEFT JOIN leases l ON l.unit_id=u.id AND l.end_date IS NULL WHERE u.archived_at IS NULL ORDER BY 1, 2, 4",
};
export async function GET(request: Request) {
  await requireSession();
  const asked = new URL(request.url).searchParams.get("type") ?? "payments";
  const type = asked === "arrears" || Object.hasOwn(queries, asked) ? asked : "payments";
  const rows: Record<string, unknown>[] = type === "arrears"
    ? (await ledger(pool)).filter((l) => l.since).map((l) => ({ tenant: l.full_name, phone: l.phone, house: l.nickname, apartment: l.label, owed: l.owed / 100, currency: l.currency, direction: l.mode === "outgoing" ? "out" : "in", overdue_since: l.since }))
    : (await pool.query(queries[type])).rows;
  const keys = rows[0] ? Object.keys(rows[0]) : ["no_records"];
  const csv = "\uFEFF" + [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ajc-${type}.csv"`, "Cache-Control": "no-store" } });
}
