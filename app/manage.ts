"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { addDays, format, parseISO } from "date-fns";
import { pool } from "@/lib/db/client";
import { day, ledger } from "@/lib/ledger";
import { log } from "@/lib/log";
import { money, toMinor } from "@/lib/money";
import { firstOpenStart } from "@/lib/rent";
const uuid = z.string().uuid();
const isoDay = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export async function changeRent(leaseId: string, _: string, form: FormData) {
  const user = await requireSession();
  const p = z.object({ amount: z.coerce.number().positive().max(1e10), startsOn: isoDay }).safeParse(Object.fromEntries(form));
  if (!p.success) return "Enter the new rent and the date it starts";
  const [l] = await ledger(pool, "WHERE l.id=$1", [uuid.parse(leaseId)]);
  if (!l || l.end_date) return "This tenant has moved out, so the rent cannot change.";
  if (l.currency === "XAF" && !Number.isInteger(p.data.amount)) return "XAF has no decimals";
  const open = firstOpenStart(l.list) ?? l.start_date;
  if (p.data.startsOn < open) return `Months until ${day(format(addDays(parseISO(open), -1), "yyyy-MM-dd"))} are already paid. The new rent starts on ${day(open)}. Please choose that date or later.`;
  const last = (l.rent_history as { until: string }[]).at(-1)?.until;
  if (last && p.data.startsOn < last) return `An earlier rent change covers months until ${day(last)}. Choose a later date.`;
  await pool.query("UPDATE leases SET rent_history = rent_history || jsonb_build_array(jsonb_build_object('until', $3::text, 'amount', rent_amount)), rent_amount=$2 WHERE id=$1 AND end_date IS NULL", [leaseId, p.data.amount, p.data.startsOn]);
  await log(user, `${user} changed the rent for ${l.full_name} in ${l.label} (${l.nickname}) from ${money(l.terms.amount, l.currency)} to ${money(toMinor(String(p.data.amount)), l.currency)}, starting ${day(p.data.startsOn)}.`, { house: l.house_id, unit: l.unit_id, tenant: l.tenant_id });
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
  const user = await requireSession();
  const on = form.get("owner") === "on";
  const t = (await pool.query("UPDATE tenants SET is_owner=$2 WHERE id=$1 RETURNING full_name", [uuid.parse(tenantId), on])).rows[0];
  if (t) await log(user, `${user} ${on ? "marked" : "unmarked"} ${t.full_name} as an owner.`, { tenant: tenantId });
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
