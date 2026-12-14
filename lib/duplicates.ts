import { pool } from "./db/client";
import { nameKey, phoneKey } from "./phone";
/** Returns a plain-English problem with this person, or null when all is fine. */
export async function checkPerson(name: string, phone: string | null, exceptId?: string) {
  if (phone && phone.replace(/\D/g, "").length < 7) return "That phone number looks too short.";
  const { rows } = await pool.query("SELECT id, full_name, phone FROM tenants");
  const key = phone ? phoneKey(phone) : null;
  for (const t of rows) {
    if (t.id === exceptId) continue;
    if (key && key === phoneKey(t.phone ?? "")) return `This phone number belongs to ${t.full_name}. Open him instead.`;
    if (nameKey(t.full_name) === nameKey(name)) return "A tenant with this name already exists. Open him instead.";
  }
  return null;
}
