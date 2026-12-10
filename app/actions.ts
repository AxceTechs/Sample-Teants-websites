"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";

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
  await pool.query("DELETE FROM units u WHERE id=$1 AND house_id=$2 AND NOT EXISTS (SELECT 1 FROM leases WHERE unit_id=u.id)", [unitId, houseId]);
  revalidatePath(`/houses/${houseId}`);
}
