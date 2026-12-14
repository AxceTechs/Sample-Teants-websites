import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { z } from "zod";
import { ActionForm, Submit } from "@/components/forms";
import { Empty, Header } from "@/components/ui";
import { addFile, removeFile } from "@/app/more";
import { pool } from "@/lib/db/client";
export default async function Safe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();
  const u = (await pool.query("SELECT label, house_id FROM units WHERE id=$1", [id])).rows[0];
  if (!u) notFound();
  const { rows } = await pool.query("SELECT id, name, byte_size FROM unit_files WHERE unit_id=$1 ORDER BY created_at DESC", [id]);
  return (
    <>
      <Header back={`/houses/${u.house_id}`} title={`${u.label} documents`} subtitle="Tenancy agreements, ID copies and photos. 4 MB per file." />
      <div className="panel"><ActionForm single action={addFile.bind(null, id)}><input name="file" type="file" required aria-label="File" accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx" className="field py-3" /><Submit>Upload to safe</Submit></ActionForm></div>
      {rows.length === 0 && <Empty title="No documents yet">Upload the first document above.</Empty>}
      <ul className="space-y-2">{rows.map((f) => (
        <li key={f.id} className="panel flex flex-wrap items-center gap-3">
          <FileText size={20} />
          <a href={`/files/${f.id}`} target="_blank" className="min-w-0 flex-1 break-words font-bold underline">{f.name}<span className="block text-sm font-normal text-muted">{Math.ceil(f.byte_size / 1024)} KB</span></a>
          <form action={removeFile.bind(null, f.id)}><Submit quiet ask={`Delete ${f.name}?`}>Delete</Submit></form>
        </li>))}</ul>
    </>
  );
}
