import { pool } from "@/lib/db/client";
import { ProgressBar } from "./charts";
export async function Storage() {
  const bytes = Number((await pool.query("SELECT pg_database_size(current_database()) AS b")).rows[0].b);
  const limit = (Number(process.env.STORAGE_LIMIT_MB) || 500) * 1048576, pct = (bytes / limit) * 100;
  return (
    <section className="panel space-y-1"><p>Storage used: <b>{Math.round(bytes / 1048576)} MB of {Math.round(limit / 1048576)} MB</b></p>
      <ProgressBar paid={bytes} expected={limit} c={pct >= 90 ? "notpaid" : pct >= 70 ? "pending" : "paid"} />
      {pct >= 70 && <p className={`text-sm ${pct >= 90 ? "text-danger" : "text-warn"}`}>Remove old documents or upgrade the database.</p>}</section>
  );
}
