import { Remove } from "@/components/remove";
import { deleteCollection } from "@/app/manage";
import { Modal } from "@/components/modal";
import { Empty, Hero, primary } from "@/components/ui";
import { ChevronRight, House, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { addHouse, editCollection } from "@/app/actions";
import { pool } from "@/lib/db/client";
export default async function Collection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [c, houses] = await Promise.all([
    pool.query("SELECT name, currency, is_default FROM collections WHERE id=$1", [id]),
    pool.query("SELECT id, nickname, location FROM houses WHERE collection_id=$1 ORDER BY nickname", [id])]);
  if (!c.rows[0]) notFound();
  return (
    <>
      <Hero back="/" title={c.rows[0].name} subtitle="Choose which house to view details.">
        <Modal title="Add a house" className={primary} trigger={<><Plus size={18} />Add house</>}>
          <ActionForm action={addHouse}>
            <input type="hidden" name="collection" value={id} />
            <input name="nickname" required placeholder="Nickname" aria-label="Nickname" className="field" />
            <input name="address" required placeholder="Address" aria-label="Address" className="field" />
            <input name="location" required placeholder="Location" aria-label="Location" className="field" />
            <select name="type" aria-label="Type" defaultValue="residential" className="field">
              <option value="residential">Residential</option><option value="land">Land</option>
              <option value="commercial">Commercial</option><option value="industrial">Industrial</option>
            </select>
            <input name="units" type="number" min={0} max={200} required placeholder="Number of apartments or plots" aria-label="Number of apartments or plots" className="field sm:col-span-2" />
            <Submit>Add house</Submit>
          </ActionForm>
        </Modal>
        <Modal title="Edit collection" className="btn btn-ghost" trigger="Edit">
          <ActionForm single action={editCollection.bind(null, id)}><input name="name" required defaultValue={c.rows[0].name} readOnly={c.rows[0].is_default} aria-label="Collection name" className="field" /><select name="currency" aria-label="Currency" defaultValue={c.rows[0].currency} className="field"><option value="XAF">XAF</option><option value="NGN">Naira (NGN)</option></select><Submit>Save</Submit></ActionForm>
        </Modal>
      </Hero>
      {houses.rows.length === 0 && <Empty title="No houses yet">Tap Add house to start.</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {houses.rows.map((h) => (
          <li key={h.id}>
            <Link href={`/houses/${h.id}`} className="group flex h-full min-h-40 flex-col justify-between gap-6 rounded-[2rem] border border-line/10 bg-surface p-5 transition hover:border-line/30">
              <span className="flex items-center justify-between"><span className="grid h-11 w-11 place-items-center rounded-full bg-raised"><House size={20} /></span><ChevronRight size={20} className="text-muted transition group-hover:translate-x-1 motion-reduce:transform-none" /></span>
              <span className="min-w-0"><b className="block break-words font-display text-3xl leading-tight">{h.nickname}</b><span className="text-sm text-muted">{h.location}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <Remove label="Delete collection" action={deleteCollection.bind(null, id)} />
    </>
  );
}
