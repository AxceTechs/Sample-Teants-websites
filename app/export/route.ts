import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { ledger, today } from "@/lib/ledger";
import { rentColour, type Charge } from "@/lib/rent";
const cell = (v: unknown) => { const s = String(v ?? ""); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
const queries: Record<string, string> = {
  payments: "SELECT receipt_no, paid_on, snapshot->>'tenant' AS tenant, snapshot->>'place' AS place, amount, currency, method, reference, note, voided_at IS NOT NULL AS voided, void_reason, created_by AS recorded_by, (SELECT CASE WHEN COALESCE(l.rent_mode, CASE WHEN t.is_owner THEN 'none' ELSE 'income' END)='outgoing' THEN 'out' ELSE 'in' END FROM leases l LEFT JOIN lease_tenants lt ON lt.lease_id=l.id AND lt.is_primary LEFT JOIN tenants t ON t.id=lt.tenant_id WHERE l.id=payments.lease_id LIMIT 1) AS direction FROM payments ORDER BY receipt_no",
  tenants: "SELECT full_name, phone, created_by FROM tenants ORDER BY full_name",
  apartments: "SELECT c.name AS collection, h.nickname AS house, h.location, u.label AS apartment, u.unit_type, CASE WHEN l.id IS NULL THEN 'empty' ELSE 'occupied' END AS status, l.rent_amount, l.currency FROM units u JOIN houses h ON h.id=u.house_id JOIN collections c ON c.id=h.collection_id LEFT JOIN leases l ON l.unit_id=u.id AND l.end_date IS NULL WHERE u.archived_at IS NULL ORDER BY 1, 2, 4",
};
async function build(type: string): Promise<Record<string, unknown>[]> {
  if (type === "arrears") return (await ledger(pool)).filter((l) => l.since).map((l) => ({ tenant: l.full_name, phone: l.phone, house: l.nickname, apartment: l.label, owed: l.owed / 100, currency: l.currency, direction: l.mode === "outgoing" ? "out" : "in", overdue_since: l.since }));
  if (type === "rentdue") return (await ledger(pool)).flatMap((l) => (l.list as Charge[]).map((c) => ({ tenant: l.full_name, house: l.nickname, apartment: l.label, month_start: c.start, due: c.due / 100, paid: c.paid / 100, balance: (c.due - c.paid) / 100, currency: l.currency, colour: rentColour(c, today()), direction: l.mode === "outgoing" ? "out" : "in", brought_forward: !!c.opening })));
  if (type === "apartments") {
    const [u, act] = await Promise.all([pool.query("SELECT u.id, c.name AS collection, h.nickname AS house, u.label AS apartment, u.unit_type FROM units u JOIN houses h ON h.id=u.house_id JOIN collections c ON c.id=h.collection_id WHERE u.archived_at IS NULL ORDER BY 2, 3, 4"), ledger(pool, "WHERE l.end_date IS NULL")]);
    const by = new Map(act.map((l) => [l.unit_id, l]));
    return u.rows.map((r) => { const l = by.get(r.id); return { collection: r.collection, house: r.house, apartment: r.apartment, type: r.unit_type, status: l ? l.colour : "empty", tenant: l?.full_name, phone: l?.phone, rent: l ? l.terms.amount / 100 : "", currency: l?.currency, paid_up_to: l?.until }; });
  }
  return (await pool.query(queries[type])).rows;
}
export async function GET(request: Request) {
  await requireSession();
  const asked = new URL(request.url).searchParams.get("type") ?? "payments";
  const type = ["arrears", "rentdue", "apartments"].includes(asked) || Object.hasOwn(queries, asked) ? asked : "payments";
  const rows = await build(type);
  const keys = rows[0] ? Object.keys(rows[0]) : ["no_records"];
  const csv = "\uFEFF" + [keys, ...rows.map((r) => keys.map((k) => r[k]))].map((r) => r.map(cell).join(",")).join("\r\n");
  return new Response(csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="ajc-${type}.csv"`, "Cache-Control": "no-store" } });
}
