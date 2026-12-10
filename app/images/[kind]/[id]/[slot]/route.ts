import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
export async function GET(_: Request, { params }: { params: Promise<{ kind: string; id: string; slot: string }> }) {
  await requireSession();
  const { kind, id, slot } = await params;
  if (!z.string().uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const { rows } = kind === "house"
    ? await pool.query("SELECT data FROM house_images WHERE house_id=$1 AND slot=$2", [id, slot === "2" ? 2 : 1])
    : await pool.query("SELECT data FROM tenant_images WHERE tenant_id=$1", [id]);
  if (!rows[0]) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(rows[0].data), { headers: { "Content-Type": "image/jpeg", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, max-age=31536000, immutable" } });
}
