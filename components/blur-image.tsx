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
      <dialog ref={full} aria-label={alt} onClick={(e) => { e.stopPropagation(); full.current?.close(); }} className="m-0 h-dvh max-h-none w-dvw max-w-none cursor-zoom-out bg-black/95 p-0 backdrop:bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="h-full w-full object-contain" />
        <span className="absolute right-4 top-[max(1rem,env(safe-area-inset-top))] grid h-11 w-11 place-items-center rounded-full bg-white/20 text-white"><X /></span>
      </dialog>
    </div>
  );
}
