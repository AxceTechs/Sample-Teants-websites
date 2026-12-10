import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { addUnit, deleteUnit } from "@/app/actions";
import { pool } from "@/lib/db/client";
export default async function House({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const [h, units] = await Promise.all([
    pool.query("SELECT nickname, location, address, type, collection_id FROM houses WHERE id=$1", [id]),
    pool.query("SELECT id, label FROM units WHERE house_id=$1 AND archived_at IS NULL ORDER BY length(label), label", [id])]);
  const house = h.rows[0];
  if (!house) notFound();
  return (
    <>
      <Link href={`/collections/${house.collection_id}`} className="inline-block py-2">‹ Back to houses</Link>
      <div className="break-words text-center">
        <h1 className="text-2xl font-bold text-[#CDEBC8]">{house.nickname}</h1>
        <p className="italic text-[#D8C24A]">Location: {house.location}</p>
        <p className="text-sm text-white/70">{house.address} ({house.type})</p>
      </div>
      <ul className="divide-y divide-white/10">
        {units.rows.map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/defaults/unit-empty.png" alt="" className="h-12 w-12 rounded-full bg-[#3B2B28] p-2" />
            <span className="min-w-0 flex-1 break-words">{u.label}<span className="block text-sm text-white/70">Empty</span></span>
            <form action={deleteUnit.bind(null, id, u.id)}><Submit ask={`Delete ${u.label}?`}>Delete</Submit></form>
          </li>
        ))}
      </ul>
      <ActionForm action={addUnit.bind(null, id)}>
        <input name="label" required placeholder="Unit or plot name" aria-label="Unit or plot name" className="field" />
        <Submit>Add unit</Submit>
      </ActionForm>
    </>
  );
}
