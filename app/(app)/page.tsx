import { Modal } from "@/components/modal";
import { Header, card, primary } from "@/components/ui";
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
      <Header title="Collections"><Modal title="New collection" className={primary} trigger={<><Plus size={18} />New collection</>}>
<ActionForm action={addCollection}><input name="name" required placeholder="Collection name" aria-label="Collection name" className="field" /><Submit>Add collection</Submit></ActionForm></Modal></Header>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {rows.map((c) => (
          <li key={c.id}><Link href={`/collections/${c.id}`} className={card}><FolderOpen />
            {c.name}<span className="text-sm font-normal">{c.houses} houses</span></Link></li>
        ))}
      </ul>
    </>
  );
}
