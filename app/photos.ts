"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { checkPerson } from "@/lib/duplicates";
export async function savePhoto(kind: "house" | "tenant", id: string, slot: number, form: FormData) {
  const user = await requireSession();
  z.string().uuid().parse(id);
  const where = kind === "house" ? "house_id=$1 AND slot=$2" : "tenant_id=$1 AND $2::int=1";
  const file = form.get("photo");
  if (!(file instanceof File)) await pool.query(`DELETE FROM ${kind === "house" ? "house" : "tenant"}_images WHERE ${where}`, [id, slot]);
  else {
    const data = Buffer.from(await file.arrayBuffer());
    if (data.length > 1048576 || data.subarray(0, 3).toString("hex") !== "ffd8ff") return "Photo is too large or not valid";
    const set = "DO UPDATE SET data=EXCLUDED.data, byte_size=EXCLUDED.byte_size, updated_by=EXCLUDED.updated_by, updated_at=now()";
    if (kind === "house") await pool.query(`INSERT INTO house_images (house_id, slot, mime, data, byte_size, updated_by) VALUES ($1,$2,'image/jpeg',$3,$4,$5) ON CONFLICT (house_id, slot) ${set}`, [id, slot, data, data.length, user]);
    else await pool.query(`INSERT INTO tenant_images (tenant_id, mime, data, byte_size, updated_by) VALUES ($1,'image/jpeg',$2,$3,$4) ON CONFLICT (tenant_id) ${set}`, [id, data, data.length, user]);
  }
  revalidatePath("/", "layout");
  return "";
}
export async function editTenant(id: string, _: string, form: FormData) {
  await requireSession();
  const t = z.string().trim().max(200);
  const p = z.object({ name: t.min(1), phone: t, email: t, nationalId: t, occupation: t, emergencyName: t, emergencyPhone: t, notes: z.string().trim().max(1000) }).safeParse(Object.fromEntries(form));
  if (!p.success) return "Enter a name";
  const d = p.data, bad = await checkPerson(d.name, d.phone || null, id);
  if (bad) return bad;
  await pool.query("UPDATE tenants SET full_name=$2, phone=$3, email=$4, national_id=$5, occupation=$6, emergency_name=$7, emergency_phone=$8, notes=$9 WHERE id=$1",
    [z.string().uuid().parse(id), d.name, d.phone || null, d.email || null, d.nationalId || null, d.occupation || null, d.emergencyName || null, d.emergencyPhone || null, d.notes || null]);
  revalidatePath("/", "layout");
  return "";
}
