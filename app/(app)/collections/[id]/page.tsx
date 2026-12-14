import { Remove } from "@/components/remove";
import { deleteCollection } from "@/app/manage";
import { Modal } from "@/components/modal";
import { Empty, Hero, primary } from "@/components/ui";
import { ChevronRight, House, MapPin, Plus } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { addHouse, editCollection } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { Legend, StatusBar, Summary } from "@/components/charts";
import { load, tally } from "@/lib/stats";
export default async function Collection({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [c, houses] = await Promise.all([
    pool.query("SELECT name, currency, is_default FROM collections WHERE id=$1", [id]),
    pool.query("SELECT id, nickname, location, (SELECT extract(epoch FROM updated_at)::bigint FROM house_images WHERE house_id=houses.id AND slot=1) AS photo FROM houses WHERE collection_id=$1 ORDER BY nickname", [id])]);
  if (!c.rows[0]) notFound();
  const { segs: all } = await load();
  const inside = all.filter((s) => s.collection === id);
  return (
    <>
      <Hero back="/collections" title={c.rows[0].name} subtitle="Choose which house to view details.">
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
      <div className="panel space-y-2"><StatusBar segs={inside} /><Summary t={tally(inside)} /><Legend /></div>
      {houses.rows.length === 0 && <Empty title="No houses yet">Tap Add house to start.</Empty>}
      <ul className="grid gap-4 lg:grid-cols-2">
        {houses.rows.map((h) => { const mine = all.filter((s) => s.house === h.id), t = tally(mine); return (
          <li key={h.id}><Link href={`/houses/${h.id}`} className="group flex h-full flex-col overflow-hidden rounded-[2rem] border border-line/10 bg-surface transition hover:border-line/30 sm:flex-row">
            <span className="relative block h-40 shrink-0 sm:h-auto sm:w-2/5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={h.photo ? `/images/house/${h.id}/1?v=${h.photo}` : "/defaults/house-default-1.png"} alt="" loading="lazy" className={`h-full w-full ${h.photo ? "object-cover" : "object-contain p-8"}`} />
              <span className="absolute inset-0 bg-gradient-to-b from-transparent to-surface sm:bg-gradient-to-r" />
            </span>
            <span className="min-w-0 flex-1 space-y-2 p-5">
              <span className="flex items-center justify-between gap-2"><b className="break-words font-display text-2xl leading-tight">{h.nickname}</b><ChevronRight size={20} className="shrink-0 text-muted" /></span>
              <span className="flex items-center gap-1 text-sm text-muted"><MapPin size={14} />{h.location}</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-raised px-3 py-1 text-sm font-bold"><House size={14} />{t.lived}/{t.total}</span>
              <StatusBar segs={mine} /><Summary t={t} />
            </span></Link></li>); })}
      </ul>
      <Remove label="Delete collection" action={deleteCollection.bind(null, id)} />
    </>
  );
}
