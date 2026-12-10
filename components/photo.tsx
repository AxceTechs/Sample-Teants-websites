"use client";
import { useState, useTransition } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { savePhoto } from "@/app/photos";
export function PhotoUpload({ kind, id, slot = 1, has }: { kind: "house" | "tenant"; id: string; slot?: number; has: boolean }) {
  const [busy, start] = useTransition();
  const [error, setError] = useState("");
  const send = (file?: File) => start(async () => {
    try {
      const form = new FormData();
      if (file) {
        const img = await createImageBitmap(file, { imageOrientation: "from-image" });
        const scale = Math.min(1, (kind === "house" ? 1280 : 512) / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = img.width * scale; c.height = img.height * scale;
        const g = c.getContext("2d")!;
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        const blob = await new Promise<Blob>((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.82));
        form.set("photo", blob, "photo.jpg");
      }
      setError(await savePhoto(kind, id, slot, form));
    } catch { setError("Could not save the photo"); }
  });
  return (
    <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
      <label className="btn btn-ghost !min-h-10 cursor-pointer !px-4 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
        {busy ? <Loader2 size={16} className="animate-spin" /> : <Camera size={16} />}{has ? "Replace photo" : "Add photo"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => send(e.target.files?.[0])} />
      </label>
      {has && <button type="button" aria-label="Remove photo" disabled={busy} onClick={() => send()} className="icon-btn !h-10 !w-10 text-danger hover:!bg-danger/10"><Trash2 size={16} /></button>}
      {error && <span role="alert" className="text-danger">{error}</span>}
    </div>
  );
}
