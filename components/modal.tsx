"use client";
import { useRef } from "react";
import { X } from "lucide-react";
export function Modal({ trigger, className, title, children }: { trigger: React.ReactNode; className: string; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{trigger}</button>
      <dialog ref={ref} aria-label={title} className="max-h-[90dvh] w-[min(94vw,32rem)] rounded-3xl border border-white/10 bg-[#0B1626] p-5 text-white backdrop:bg-black/70">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" aria-label="Close" className="p-2" onClick={() => ref.current?.close()}><X /></button>
        </div>
        <div className="space-y-3">{children}</div>
      </dialog>
    </>
  );
}
