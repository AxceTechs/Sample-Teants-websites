import { pool } from "./db/client";
/** Writes one plain-words line to the activity log. A failure here never blocks the real action. */
export async function log(actor: string, text: string, ref: { house?: string; unit?: string; tenant?: string } = {}) {
  try {
    await pool.query("INSERT INTO activity_log (actor, text, house_id, unit_id, tenant_id) VALUES ($1,$2,$3,$4,$5)", [actor, text, ref.house ?? null, ref.unit ?? null, ref.tenant ?? null]);
  } catch (e) { console.error("activity log failed", e); }
}
