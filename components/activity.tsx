import { pool } from "@/lib/db/client";
export async function Activity({ limit = 10, house, unit, tenant }: { limit?: number; house?: string; unit?: string; tenant?: string }) {
  const { rows } = await pool.query("SELECT id, at, text FROM activity_log WHERE ($1::uuid IS NULL OR house_id=$1) AND ($2::uuid IS NULL OR unit_id=$2) AND ($3::uuid IS NULL OR tenant_id=$3) ORDER BY at DESC LIMIT $4", [house ?? null, unit ?? null, tenant ?? null, limit]);
  if (!rows.length) return null;
  return (
    <section className="space-y-2"><h2 className="font-display text-xl">Recent activity</h2>
      <ul className="panel divide-y divide-line/10">{rows.map((r) => <li key={r.id} className="py-2 text-sm">{r.text}<span className="block text-xs text-muted">{r.at.toLocaleString("en-GB", { timeZone: "Africa/Douala", dateStyle: "medium", timeStyle: "short" })}</span></li>)}</ul>
    </section>
  );
}
