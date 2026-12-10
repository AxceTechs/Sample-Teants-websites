"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { ASSIGN } from "@/lib/db/sql";

const text = z.string().trim().min(1).max(200);
const house = z.object({ collection: z.string().uuid(), nickname: text, address: text, location: text,
  type: z.enum(["land", "residential", "industrial", "commercial"]), units: z.coerce.number().int().min(0).max(200) });
const duplicate = (e: unknown) => (e as { code?: string }).code === "23505";

export async function addCollection(_: string, form: FormData) {
  const user = await requireSession();
  const name = text.safeParse(form.get("name"));
  if (!name.success) return "Enter a name";
  try {
    await pool.query("INSERT INTO collections (name, created_by) VALUES ($1, $2)", [name.data, user]);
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
    await pool.query("INSERT INTO units (house_id, label, created_by) VALUES ($1,$2,$3)", [houseId, label.data, user]);
  } catch (e) {
    if (duplicate(e)) return "That unit already exists";
    throw e;
  }
  revalidatePath(`/houses/${houseId}`);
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
  unit: z.enum(["day", "week", "month", "year"]), currency: z.enum(["XAF", "NGN"]) });
export async function assignTenant(unitId: string, _: string, form: FormData) {
  const user = await requireSession();
  const p = lease.safeParse(Object.fromEntries(form));
  if (!p.success) return "Check the dates and rent";
  const l = p.data;
  if (!l.tenant && !l.name) return "Choose a tenant or type a new name";
  if (l.currency === "XAF" && !Number.isInteger(l.amount)) return "XAF has no decimals";
  try {
    await pool.query(ASSIGN, [l.tenant || null, l.name, l.phone || null, user, unitId, l.start, l.amount, l.count, l.unit, l.currency, l.track || null]);
  } catch (e) {
    if (duplicate(e)) return "This unit already has a tenant";
    throw e;
  }
  revalidatePath("/", "layout");
  return "";
}
export async function endLease(leaseId: string) {
  await requireSession();
  await pool.query("WITH l AS (UPDATE leases SET end_date=GREATEST(start_date, (now() AT TIME ZONE 'Africa/Douala')::date) WHERE id=$1 AND end_date IS NULL RETURNING id, end_date) UPDATE lease_tenants t SET left_on=l.end_date FROM l WHERE t.lease_id=l.id", [leaseId]);
  revalidatePath("/", "layout");
}
