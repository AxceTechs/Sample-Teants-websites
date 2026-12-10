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
    <div className="flex flex-wrap items-center justify-center gap-4 text-sm">
      <label className="flex min-h-11 cursor-pointer items-center gap-2">
        {busy ? <Loader2 size={18} className="animate-spin" /> : <Camera size={18} />}{has ? "Replace photo" : "Add photo"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={(e) => send(e.target.files?.[0])} />
      </label>
      {has && <button type="button" aria-label="Remove photo" disabled={busy} onClick={() => send()} className="p-2 text-red-500"><Trash2 size={18} /></button>}
      <span role="alert" className="text-red-500">{error}</span>
    </div>
  );
}
