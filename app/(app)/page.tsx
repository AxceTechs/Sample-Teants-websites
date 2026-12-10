import { Modal } from "@/components/modal";
import { Empty, Header, card, primary } from "@/components/ui";
import { FolderOpen, Plus } from "lucide-react";
import Link from "next/link";
import { ActionForm, Submit } from "@/components/forms";
import { addCollection } from "@/app/actions";
import { pool } from "@/lib/db/client";
export const dynamic = "force-dynamic";
export default async function Home() {
  const { rows } = await pool.query(
    "SELECT c.id, c.name, count(h.id)::int AS houses FROM collections c LEFT JOIN houses h ON h.collection_id=c.id GROUP BY c.id ORDER BY c.is_default DESC, c.name");
  return (
    <>
      <Header title="Collections" subtitle="Choose a collection to see its houses.">
        <Modal title="New collection" className={primary} trigger={<><Plus size={18} />New collection</>}>
          <ActionForm single action={addCollection}><input name="name" required placeholder="Collection name" aria-label="Collection name" className="field" /><Submit>Add collection</Submit></ActionForm>
        </Modal>
      </Header>
      {rows.length === 0 && <Empty title="No collections yet">Create one to start adding houses.</Empty>}
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {rows.map((c) => (
          <li key={c.id}><Link href={`/collections/${c.id}`} className={card}><FolderOpen />
            <span className="font-display text-2xl font-normal leading-tight">{c.name}</span><span className="text-sm font-normal opacity-80">{c.houses} {c.houses === 1 ? "house" : "houses"}</span></Link></li>
        ))}
      </ul>
    </>
  );
}
