"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
const uuid = z.string().uuid();
export async function changeRent(leaseId: string, _: string, form: FormData) {
  await requireSession();
  const amount = z.coerce.number().positive().max(1e10).safeParse(form.get("amount"));
  if (!amount.success) return "Enter the new rent";
  const { rowCount } = await pool.query(`UPDATE leases SET rent_history = rent_history || jsonb_build_array(jsonb_build_object('until', ((now() AT TIME ZONE 'Africa/Douala')::date + 1)::text, 'amount', rent_amount)), rent_amount=$2
    WHERE id=$1 AND end_date IS NULL AND (currency <> 'XAF' OR $2::numeric = trunc($2::numeric))`, [uuid.parse(leaseId), amount.data]);
  if (!rowCount) return "XAF has no decimals, and ended leases can't change";
  revalidatePath("/", "layout");
  return "";
}
export async function deleteCollection(id: string) {
  await requireSession();
  const { rowCount } = await pool.query("DELETE FROM collections c WHERE id=$1 AND NOT is_default AND NOT EXISTS (SELECT 1 FROM houses WHERE collection_id=c.id)", [uuid.parse(id)]);
  if (!rowCount) return "Only an empty collection can be deleted, and never the default one";
  revalidatePath("/", "layout");
  redirect("/collections");
}
export async function deleteHouse(id: string) {
  await requireSession();
  const { rowCount } = await pool.query("DELETE FROM houses WHERE id=$1 AND NOT EXISTS (SELECT 1 FROM leases l JOIN units u ON u.id=l.unit_id WHERE u.house_id=$1)", [uuid.parse(id)]);
  if (!rowCount) return "This house has tenant history, so it can't be deleted";
  revalidatePath("/", "layout");
  redirect("/collections");
}
export async function deleteTenant(id: string) {
  await requireSession();
  uuid.parse(id);
  const blocked = await pool.query("SELECT 1 FROM lease_tenants t JOIN leases l ON l.id=t.lease_id WHERE t.tenant_id=$1 AND (l.end_date IS NULL OR EXISTS (SELECT 1 FROM payments p WHERE p.lease_id=l.id))", [id]);
  if (blocked.rowCount) return "End the lease first. Tenants with payments are kept for your records";
  await pool.query("DELETE FROM leases l WHERE id IN (SELECT lease_id FROM lease_tenants WHERE tenant_id=$1) AND NOT EXISTS (SELECT 1 FROM lease_tenants WHERE lease_id=l.id AND tenant_id<>$1)", [id]);
  await pool.query("DELETE FROM lease_tenants WHERE tenant_id=$1", [id]);
  await pool.query("DELETE FROM tenants WHERE id=$1", [id]);
  revalidatePath("/", "layout");
  redirect("/tenants");
}
export async function setOwnerTag(tenantId: string, _: string, form: FormData) {
  await requireSession();
  await pool.query("UPDATE tenants SET is_owner=$2 WHERE id=$1", [uuid.parse(tenantId), form.get("owner") === "on"]);
  revalidatePath("/", "layout");
  return "";
}
export async function setRentMode(leaseId: string, _: string, form: FormData) {
  await requireSession();
  const mode = z.enum(["income", "none", "outgoing", ""]).safeParse(form.get("mode"));
  if (!mode.success) return "Choose one of the options";
  await pool.query("UPDATE leases SET rent_mode=$2 WHERE id=$1 AND end_date IS NULL", [uuid.parse(leaseId), mode.data || null]);
  revalidatePath("/", "layout");
  return "";
}
