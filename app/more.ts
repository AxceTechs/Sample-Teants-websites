"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
import { checkPerson } from "@/lib/duplicates";
const uuid = z.string().uuid();
const done = () => { revalidatePath("/", "layout"); return ""; };
export async function addCoTenant(leaseId: string, _: string, form: FormData) {
  const user = await requireSession();
  let id = String(form.get("tenant") ?? "");
  const name = String(form.get("name") ?? "").trim().slice(0, 200);
  if (!id) {
    if (!name) return "Choose a tenant or type a name";
    const bad = await checkPerson(name, String(form.get("phone") ?? "").trim() || null);
    if (bad) return bad;
    id = (await pool.query("INSERT INTO tenants (full_name, phone, created_by) VALUES ($1,$2,$3) RETURNING id", [name, String(form.get("phone") ?? "").trim().slice(0, 40) || null, user])).rows[0].id;
  }
  await pool.query("INSERT INTO lease_tenants (lease_id, tenant_id, joined_on) VALUES ($1,$2,(now() AT TIME ZONE 'Africa/Douala')::date) ON CONFLICT (lease_id, tenant_id) DO UPDATE SET left_on=NULL", [uuid.parse(leaseId), uuid.parse(id)]);
  return done();
}
export async function makeMainTenant(leaseId: string, tenantId: string) {
  await requireSession();
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("UPDATE lease_tenants SET is_primary=false WHERE lease_id=$1", [uuid.parse(leaseId)]);
    await db.query("UPDATE lease_tenants SET is_primary=true WHERE lease_id=$1 AND tenant_id=$2 AND left_on IS NULL", [leaseId, uuid.parse(tenantId)]);
    await db.query("COMMIT");
  } catch (e) { await db.query("ROLLBACK"); throw e; } finally { db.release(); }
  done();
}
export async function removeCoTenant(leaseId: string, tenantId: string) {
  await requireSession();
  await pool.query("UPDATE lease_tenants SET left_on=(now() AT TIME ZONE 'Africa/Douala')::date WHERE lease_id=$1 AND tenant_id=$2 AND NOT is_primary", [uuid.parse(leaseId), uuid.parse(tenantId)]);
  done();
}
const kinds: [string, RegExp, string][] = [["25504446", /\.pdf$/i, "application/pdf"], ["ffd8ff", /\.jpe?g$/i, "image/jpeg"], ["89504e47", /\.png$/i, "image/png"], ["52494646", /\.webp$/i, "image/webp"],
  ["504b0304", /\.docx$/i, "application/vnd.openxmlformats-officedocument.wordprocessingml.document"], ["504b0304", /\.xlsx$/i, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"], ["d0cf11e0", /\.(doc|xls)$/i, "application/octet-stream"]];
export async function addFile(unitId: string, _: string, form: FormData) {
  const user = await requireSession();
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return "Choose a file";
  if (file.size > 4 * 1024 * 1024) return "Files must be 4 MB or smaller";
  const data = Buffer.from(await file.arrayBuffer());
  const kind = kinds.find(([magic, ext]) => data.toString("hex", 0, 4).startsWith(magic) && ext.test(file.name));
  if (!kind) return "Use a PDF, JPG, PNG, WebP, Word or Excel file";
  await pool.query("INSERT INTO unit_files (unit_id, name, mime, data, byte_size, created_by) VALUES ($1,$2,$3,$4,$5,$6)", [uuid.parse(unitId), file.name.slice(-150), kind[2], data, data.length, user]);
  return done();
}
export async function removeFile(id: string) {
  await requireSession();
  await pool.query("DELETE FROM unit_files WHERE id=$1", [uuid.parse(id)]);
  done();
}
