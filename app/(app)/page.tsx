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
      <h1 className="text-2xl font-bold">Collections</h1>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {rows.map((c) => (
          <li key={c.id}><Link href={`/collections/${c.id}`} className="blob grid min-h-32 place-content-center break-words p-4 text-center font-bold">
            {c.name}<span className="text-sm font-normal">{c.houses} houses</span></Link></li>
        ))}
      </ul>
      <ActionForm action={addCollection}>
        <input name="name" required placeholder="New collection name" aria-label="New collection name" className="field" />
        <Submit>Add collection</Submit>
      </ActionForm>
    </>
  );
}
