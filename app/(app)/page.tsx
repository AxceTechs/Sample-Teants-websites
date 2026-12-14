import { Dashboard } from "@/components/dashboard";
import { Modal } from "@/components/modal";
import { Empty, Hero, card, primary } from "@/components/ui";
import { FolderOpen, Plus } from "lucide-react";
import Link from "next/link";
import { ActionForm, Submit } from "@/components/forms";
import { addCollection } from "@/app/actions";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
const shapes = ["", "blob-coral blob-b", "blob-c", "blob-coral"];
export default async function Home() {
  const { rows } = await pool.query(
    "SELECT c.id, c.name, count(h.id)::int AS houses FROM collections c LEFT JOIN houses h ON h.collection_id=c.id GROUP BY c.id ORDER BY c.is_default DESC, c.name");
  return (
    <>
      <Hero title="Collections" subtitle="Choose a collection to see its houses.">
        <Modal title="New collection" className={primary} trigger={<><Plus size={18} />New collection</>}>
          <ActionForm single action={addCollection}><input name="name" required placeholder="Collection name" aria-label="Collection name" className="field" /><select name="currency" aria-label="Currency" defaultValue={process.env.NEXT_PUBLIC_DEFAULT_CURRENCY ?? "XAF"} className="field"><option value="XAF">XAF</option><option value="NGN">Naira (NGN)</option></select><Submit>Add collection</Submit></ActionForm>
        </Modal>
      </Hero>
      <Dashboard />
      {rows.length === 0 && <Empty title="No collections yet">Create one to start adding houses.</Empty>}
      <ul className="grid grid-cols-2 gap-x-5 gap-y-6 px-1 pt-2 md:grid-cols-3 lg:grid-cols-4">
        {rows.map((c, i) => (
          <li key={c.id}><Link href={`/collections/${c.id}`} className={`${card} ${shapes[i % shapes.length]}`}><FolderOpen />
            <span className="font-display text-2xl leading-tight">{c.name}</span><span className="text-sm font-bold opacity-85">{c.houses} {c.houses === 1 ? "house" : "houses"}</span></Link></li>
        ))}
      </ul>
    </>
  );
}
