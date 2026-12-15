"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { checkPerson } from "@/lib/duplicates";
import { ASSIGN } from "@/lib/db/sql";
import { ledger, today } from "@/lib/ledger";
import { arrears, charges, paidUntil } from "@/lib/rent";
import { money, toMinor } from "@/lib/money";
import { log } from "@/lib/log";

const text = z.string().trim().min(1).max(200);
const house = z.object({ collection: z.string().uuid(), nickname: text, address: text, location: text,
  type: z.enum(["land", "residential", "industrial", "commercial"]), units: z.coerce.number().int().min(0).max(200) });
const duplicate = (e: unknown) => (e as { code?: string }).code === "23505";

export async function addCollection(_: string, form: FormData) {
  const user = await requireSession();
  const name = text.safeParse(form.get("name"));
  const currency = z.enum(["XAF", "NGN"]).safeParse(form.get("currency"));
  if (!name.success || !currency.success) return "Enter a name and choose a currency";
  try {
    await pool.query("INSERT INTO collections (name, created_by, currency) VALUES ($1, $2, $3)", [name.data, user, currency.data]);
    await log(user, `${user} created the collection "${name.data}".`);
  } catch (e) {
    if (duplicate(e)) return "That name is already used";
    throw e;
  }
  revalidatePath("/");
  return "";
}
export async function addHouse(_: string, form: FormData) {
  const user = await requireSession();
  const p = house.safeParse(Object.fromEntries(form));
  if (!p.success) return "Check the form: all fields are required, units 0 to 200";
  const h = p.data;
  const prefix = h.type === "land" ? "Plot" : h.type === "residential" ? "Apartment" : "Unit";
  const { rows } = await pool.query(
    `WITH h AS (INSERT INTO houses (collection_id, nickname, address, location, type, created_by)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id),
     u AS (INSERT INTO units (house_id, label, created_by)
       SELECT h.id, $7::text || ' ' || n, $6 FROM h, generate_series(1, $8::int) n)
     SELECT id FROM h`,
    [h.collection, h.nickname, h.address, h.location, h.type, user, prefix, h.units]);
  redirect(`/houses/${rows[0].id}`);
}
export async function addUnit(houseId: string, _: string, form: FormData) {
  const user = await requireSession();
  const label = text.safeParse(form.get("label"));
  if (!label.success) return "Enter a name";
  try {
    await pool.query("INSERT INTO units (house_id, label, created_by, unit_type) VALUES ($1,$2,$3,$4)", [houseId, label.data, user, String(form.get("unitType") ?? "").trim().slice(0, 60) || null]);
  } catch (e) {
    if (duplicate(e)) return "That apartment already exists";
    throw e;
  }
  revalidatePath(`/houses/${houseId}`);
  return "";
}
export async function editUnit(houseId: string, unitId: string, _: string, form: FormData) {
  await requireSession();
  const p = z.object({ label: text, unitType: z.string().trim().max(60) }).safeParse(Object.fromEntries(form));
  if (!p.success) return "Enter a name";
  try {
    await pool.query("UPDATE units SET label=$3, unit_type=$4 WHERE id=$1 AND house_id=$2", [unitId, houseId, p.data.label, p.data.unitType || null]);
  } catch (e) {
    if (duplicate(e)) return "Another apartment already has that name";
    throw e;
  }
  revalidatePath("/", "layout");
  return "";
}
export async function editHouse(id: string, _: string, form: FormData) {
  const user = await requireSession();
  const p = z.object({ nickname: text, location: text, address: text }).safeParse(Object.fromEntries(form));
  if (!p.success) return "All fields are required";
  await pool.query("UPDATE houses SET nickname=$2, location=$3, address=$4 WHERE id=$1", [id, p.data.nickname, p.data.location, p.data.address]);
  await log(user, `${user} edited the house ${p.data.nickname}.`, { house: id });
  revalidatePath("/", "layout");
  return "";
}
export async function editCollection(id: string, _: string, form: FormData) {
  await requireSession();
  const name = text.safeParse(form.get("name"));
  const currency = z.enum(["XAF", "NGN"]).safeParse(form.get("currency"));
  if (!name.success || !currency.success) return "Enter a name and choose a currency";
  try {
    await pool.query("UPDATE collections SET name=CASE WHEN is_default THEN name ELSE $2 END, currency=$3 WHERE id=$1", [id, name.data, currency.data]);
  } catch (e) {
    if (duplicate(e)) return "That name is already used";
    throw e;
  }
  revalidatePath("/", "layout");
  return "";
}
export async function deleteUnit(houseId: string, unitId: string) {
  await requireSession();
  await pool.query("UPDATE units u SET archived_at=now() WHERE id=$1 AND house_id=$2 AND EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id) AND NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id AND end_date IS NULL)", [unitId, houseId]);
  await pool.query("DELETE FROM units u WHERE id=$1 AND house_id=$2 AND NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id)", [unitId, houseId]);
  revalidatePath(`/houses/${houseId}`);
}
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const lease = z.object({ tenant: z.union([z.string().uuid(), z.literal("")]), name: z.string().trim().max(200), phone: z.string().trim().max(40),
  start: date, track: z.union([date, z.literal("")]), amount: z.coerce.number().positive(), count: z.coerce.number().int().min(1).max(3650),
  unit: z.enum(["day", "week", "month", "year"]), currency: z.enum(["XAF", "NGN"]), opening: z.coerce.number().min(0).max(1e10), deposit: z.coerce.number().min(0).max(1e10) });
export async function assignTenant(unitId: string, _: string, form: FormData) {
  const user = await requireSession();
  const p = lease.safeParse(Object.fromEntries(form));
  if (!p.success) return "Check the dates and rent";
  const l = p.data;
  if (!l.tenant && !l.name) return "Choose a tenant or type a new name";
  if (!l.tenant) { const bad = await checkPerson(l.name, l.phone || null); if (bad) return bad; }
  if (l.currency === "XAF" && !Number.isInteger(l.amount)) return "XAF has no decimals";
  try {
    await pool.query(ASSIGN, [l.tenant || null, l.name, l.phone || null, user, unitId, l.start, l.amount, l.count, l.unit, l.currency, l.track || null, l.opening, l.deposit]);
  } catch (e) {
    if (duplicate(e)) return "A tenant already lives in this apartment";
    throw e;
  }
  const who = (await pool.query("SELECT h.id AS house, h.nickname, u.label, COALESCE((SELECT full_name FROM tenants WHERE id=$2::uuid), $3::text) AS name FROM units u JOIN houses h ON h.id=u.house_id WHERE u.id=$1", [unitId, l.tenant || null, l.name])).rows[0];
  if (who) await log(user, `${user} moved ${who.name} into ${who.label} (${who.nickname}).`, { house: who.house, unit: unitId, tenant: l.tenant || undefined });
  revalidatePath("/", "layout");
  return "";
}
export async function endLease(leaseId: string) {
  const user = await requireSession();
  const [info] = await ledger(pool, "WHERE l.id=$1", [leaseId]);
  await pool.query("DELETE FROM leases l WHERE id=$1 AND start_date > (now() AT TIME ZONE 'Africa/Douala')::date AND NOT EXISTS (SELECT 1 FROM payments WHERE lease_id=l.id)", [leaseId]);
  await pool.query("WITH l AS (UPDATE leases SET end_date=GREATEST(start_date, (now() AT TIME ZONE 'Africa/Douala')::date) WHERE id=$1 AND end_date IS NULL RETURNING id, end_date) UPDATE lease_tenants t SET left_on=l.end_date FROM l WHERE t.lease_id=l.id", [leaseId]);
  if (info) await log(user, `${user} moved ${info.full_name} out of ${info.label} (${info.nickname}).`, { house: info.house_id, unit: info.unit_id, tenant: info.tenant_id });
  revalidatePath("/", "layout");
}
const payment = z.object({ amount: z.coerce.number().positive().max(1e10), paidOn: date, method: z.enum(["cash", "bank_transfer", "mobile_money", "other"]),
  reference: z.string().trim().max(100), note: z.string().trim().max(500) });
export async function recordPayment(leaseId: string, _: string, form: FormData) {
  const user = await requireSession();
  const p = payment.safeParse(Object.fromEntries(form));
  if (!p.success || p.data.paidOn > today()) return "Check the amount and date (not in the future)";
  const d = p.data;
  const db = await pool.connect();
  let id = "";
  try {
    await db.query("BEGIN");
    await db.query("SELECT 1 FROM leases WHERE id=$1 FOR UPDATE", [leaseId]);
    const [l] = await ledger(db, "WHERE l.id=$1", [leaseId]);
    if (l.mode === "none") return "No rent is counted for this apartment.";
    if (l.currency === "XAF" && !Number.isInteger(d.amount)) return "XAF has no decimals";
    const payer = (await db.query("SELECT t.id, t.full_name FROM lease_tenants x JOIN tenants t ON t.id=x.tenant_id WHERE x.lease_id=$1 AND t.id::text=$2", [leaseId, String(form.get("paidBy"))])).rows[0] ?? { id: l.tenant_id, full_name: l.full_name };
    const total = toMinor(l.paid) + toMinor(String(d.amount));
    const after = charges(l.terms, today(), total);
    const credit = total - after.reduce((s, c) => s + c.paid, 0);
    if (credit > 0 && !l.end_date) return "This amount is too far ahead. Please enter a smaller amount.";
    const lines = after.map((c) => ({ start: c.start, end: c.end, balance: c.due - c.paid, applied: c.paid - (l.list.find((b: { start: string }) => b.start === c.start)?.paid ?? 0) })).filter((x) => x.applied > 0);
    const snapshot = { mode: l.mode, org: [process.env.ORG_NAME ?? "AJC Assets", process.env.ORG_ADDRESS, process.env.ORG_PHONE].filter(Boolean), tenant: payer.full_name,
      place: `${l.nickname}, ${l.label}, ${l.address}`, lines, owed: arrears(after, today()), credit, until: paidUntil(after) };
    id = (await db.query(`INSERT INTO payments (lease_id, paid_by_tenant_id, amount, currency, paid_on, method, reference, note, snapshot, created_by)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [leaseId, payer.id, d.amount, l.currency, d.paidOn, d.method, d.reference || null, d.note || null, JSON.stringify(snapshot), user])).rows[0].id;
    await db.query("COMMIT");
    await log(user, `${user} recorded ${money(toMinor(String(d.amount)), l.currency)} from ${payer.full_name} (${l.nickname}, ${l.label}).`, { house: l.house_id, unit: l.unit_id, tenant: payer.id });
  } finally {
    if (!id) await db.query("ROLLBACK");
    db.release();
  }
  revalidatePath("/", "layout");
  redirect(`/receipts/${id}`);
}
export async function voidPayment(id: string, _: string, form: FormData) {
  const info = (await pool.query("SELECT p.receipt_no, l.unit_id, u.house_id FROM payments p JOIN leases l ON l.id=p.lease_id JOIN units u ON u.id=l.unit_id WHERE p.id=$1", [id])).rows[0];
  const user = await requireSession();
  const reason = text.safeParse(form.get("reason"));
  if (!reason.success) return "Give a reason";
  await pool.query("UPDATE payments SET voided_at=now(), voided_by=$2, void_reason=$3 WHERE id=$1 AND voided_at IS NULL", [id, user, reason.data]);
  if (info) await log(user, `${user} cancelled receipt AJC-${String(info.receipt_no).padStart(6, "0")}. Reason: ${reason.data}`, { house: info.house_id, unit: info.unit_id });
  revalidatePath("/", "layout");
  return "";
}
