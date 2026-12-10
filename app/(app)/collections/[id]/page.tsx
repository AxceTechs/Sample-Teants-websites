import { Modal } from "@/components/modal";
import { Header, card, primary } from "@/components/ui";
import { House, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { addHouse } from "@/app/actions";
import { pool } from "@/lib/db/client";
export default async function Collection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [c, houses] = await Promise.all([
    pool.query("SELECT name FROM collections WHERE id=$1", [id]),
    pool.query("SELECT id, nickname, location FROM houses WHERE collection_id=$1 ORDER BY nickname", [id])]);
  if (!c.rows[0]) notFound();
  return (
    <>
      <Header back="/" title={c.rows[0].name} />
      <p className="text-center">Choose which house to view details</p>
      {houses.rows.length === 0 && <p>No houses yet. Tap Add house to start.</p>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {houses.rows.map((h) => (
          <li key={h.id}><Link href={`/houses/${h.id}`} className={card}><House />
            {h.nickname}<span className="text-sm font-normal">{h.location}</span></Link></li>
        ))}
      </ul>
      <Modal title="Add a house" className={`${primary} mx-auto`} trigger={<><Plus size={18} />Add house</>}>
      <ActionForm action={addHouse}>
        <input type="hidden" name="collection" value={id} />
        <input name="nickname" required placeholder="Nickname" aria-label="Nickname" className="field" />
        <input name="address" required placeholder="Address" aria-label="Address" className="field" />
        <input name="location" required placeholder="Location" aria-label="Location" className="field" />
        <select name="type" aria-label="Type" defaultValue="residential" className="field">
          <option value="residential">Residential</option><option value="land">Land</option>
          <option value="commercial">Commercial</option><option value="industrial">Industrial</option>
        </select>
        <input name="units" type="number" min={0} max={200} required placeholder="Number of apartments or plots" aria-label="Number of apartments or plots" className="field" />
        <Submit>Add house</Submit>
      </ActionForm></Modal>
    </>
  );
}
