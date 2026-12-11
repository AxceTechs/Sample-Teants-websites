import { z } from "zod";
import { requireSession } from "@/lib/auth";
import { pool } from "@/lib/db/client";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireSession();
  const { id } = await params;
  const f = z.string().uuid().safeParse(id).success ? (await pool.query("SELECT name, mime, data FROM unit_files WHERE id=$1", [id])).rows[0] : null;
  if (!f) return new Response(null, { status: 404 });
  const how = f.mime.startsWith("image/") || f.mime === "application/pdf" ? "inline" : "attachment";
  return new Response(new Uint8Array(f.data), { headers: { "Content-Type": f.mime, "Content-Disposition": `${how}; filename*=UTF-8''${encodeURIComponent(f.name)}`, "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
}
