import Link from "next/link";
import { addCoTenant, makeMainTenant, removeCoTenant } from "@/app/more";
import { pool } from "@/lib/db/client";
import { ActionForm, Submit } from "./forms";
import { Modal } from "./modal";
export async function CoTenants({ leaseId, ended }: { leaseId: string; ended: boolean }) {
  const [on, others] = await Promise.all([
    pool.query("SELECT t.id, t.full_name, l.is_primary FROM lease_tenants l JOIN tenants t ON t.id=l.tenant_id WHERE l.lease_id=$1 AND (l.left_on IS NULL OR $2) ORDER BY l.is_primary DESC", [leaseId, ended]),
    pool.query("SELECT id, full_name FROM tenants WHERE id NOT IN (SELECT tenant_id FROM lease_tenants WHERE lease_id=$1 AND left_on IS NULL) ORDER BY full_name", [leaseId])]);
  return (
    <div className="space-y-2">
      {on.rows.map((t) => <div key={t.id} className="flex items-center justify-between gap-2"><Link href={`/tenants/${t.id}`} className="underline">{t.full_name}{t.is_primary && " (main)"}</Link>
        {!ended && !t.is_primary && <form action={makeMainTenant.bind(null, leaseId, t.id)}><Submit>Make main tenant</Submit></form>}
        {!ended && !t.is_primary && <form action={removeCoTenant.bind(null, leaseId, t.id)}><Submit quiet ask={`Remove ${t.full_name} from this apartment?`}>Remove</Submit></form>}</div>)}
      {!ended && <Modal title="Add tenant to apartment" className="btn btn-ghost" trigger="Add tenant"><ActionForm single action={addCoTenant.bind(null, leaseId)}>
        <select name="tenant" aria-label="Existing tenant" className="field"><option value="">New tenant</option>{others.rows.map((t) => <option key={t.id} value={t.id}>{t.full_name}</option>)}</select>
        <input name="name" placeholder="New tenant name" aria-label="New tenant name" className="field" /><input name="phone" placeholder="Phone" aria-label="Phone" className="field" /><Submit>Add</Submit></ActionForm></Modal>}
    </div>
  );
}
