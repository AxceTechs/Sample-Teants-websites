"use client";
import { useRef } from "react";
import { X } from "lucide-react";
/** Photo at its real aspect ratio over a blurred copy. Tap it to see it full screen. */
export function BlurImage({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  const full = useRef<HTMLDialogElement>(null);
  const open = () => full.current?.showModal();
  return (
    <div role="button" tabIndex={0} aria-label={`View ${alt} full screen`} onClick={open} onKeyDown={(e) => e.key === "Enter" && open()} className={`relative cursor-zoom-in overflow-hidden ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden className="absolute inset-0 h-full w-full scale-125 object-cover opacity-90 blur-2xl" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="relative h-full w-full object-contain" />
      <dialog ref={full} aria-label={alt} onClick={(e) => { e.stopPropagation(); full.current?.close(); }} className="m-auto max-h-[85dvh] w-[min(92vw,56rem)] cursor-zoom-out overflow-hidden rounded-3xl bg-black p-0 backdrop:bg-black/80">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="max-h-[85dvh] w-full object-contain" />
        <span className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-white/20 text-white"><X /></span>
      </dialog>
    </div>
  );
}
