import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { pool } from "@/lib/db/client";
import { verify } from "@/lib/session";
export const dynamic = "force-dynamic";
export default async function Home() {
  if (!(await verify((await cookies()).get("session")?.value))) redirect("/login");
  const { rows } = await pool.query<{ id: string; name: string }>("SELECT id, name FROM collections ORDER BY is_default DESC, name");
  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-6 text-2xl font-bold">Collections</h1>
      <ul className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {rows.map((c) => <li key={c.id} className="blob grid h-32 place-items-center p-4 text-center font-bold">{c.name}</li>)}
      </ul>
    </main>
  );
}
