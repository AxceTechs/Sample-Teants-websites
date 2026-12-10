"use client";
import { useRef } from "react";
import { X } from "lucide-react";
export function Modal({ trigger, className, title, children }: { trigger: React.ReactNode; className: string; title: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{trigger}</button>
      <dialog ref={ref} aria-label={title} className="sheet" onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
        <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="font-display text-3xl leading-tight">{title}</h2>
            <button type="button" aria-label="Close" className="icon-btn border border-line/15" onClick={() => ref.current?.close()}><X size={20} /></button>
          </div>
          <div className="space-y-4">{children}</div>
        </div>
      </dialog>
    </>
  );
}
