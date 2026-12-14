import Link from "next/link";
import { FolderOpen, Plus } from "lucide-react";
import { ActionForm, Submit } from "@/components/forms";
import { Legend, StatusBar, Summary } from "@/components/charts";
import { Modal } from "@/components/modal";
import { Empty, Hero, primary } from "@/components/ui";
import { addCollection } from "@/app/actions";
import { pool } from "@/lib/db/client";
import { load, owedText, tally } from "@/lib/stats";
export const dynamic = "force-dynamic";
export default async function Collections() {
  const [cs, { segs }] = await Promise.all([pool.query("SELECT c.id, c.name, c.currency, count(h.id)::int AS houses FROM collections c LEFT JOIN houses h ON h.collection_id=c.id GROUP BY c.id ORDER BY c.is_default DESC, c.name"), load()]);
  return (
    <>
      <Hero title="Collections" subtitle="Choose a collection to see its houses.">
        <Modal title="New collection" className={primary} trigger={<><Plus size={18} />New collection</>}>
          <ActionForm single action={addCollection}><input name="name" required placeholder="Collection name" aria-label="Collection name" className="field" /><Submit>Add collection</Submit></ActionForm>
        </Modal>
      </Hero>
      <div className="panel space-y-2"><StatusBar segs={segs} /><Summary t={tally(segs)} /><Legend /></div>
      {cs.rows.length === 0 && <Empty title="No collections yet">Create one to start adding houses.</Empty>}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cs.rows.map((c) => { const mine = segs.filter((s) => s.collection === c.id), t = tally(mine), owed = owedText(mine); return (
          <li key={c.id}><Link href={`/collections/${c.id}`} className="panel block h-full space-y-2 transition hover:border-line/30">
            <span className="flex items-center gap-2"><FolderOpen size={20} /><b className="min-w-0 flex-1 break-words font-display text-2xl">{c.name}</b><span className="badge">{c.currency}</span></span>
            <span className="block text-sm text-muted">{c.houses} {c.houses === 1 ? "house" : "houses"} · {t.lived}/{t.total} apartments lived in</span>
            <StatusBar segs={mine} /><Summary t={t} />
            {owed && <span className="block text-sm font-bold text-danger">Money still owed: {owed}</span>}
          </Link></li>); })}
      </ul>
    </>
  );
}
