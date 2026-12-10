import Link from "next/link";
import { ChevronLeft } from "lucide-react";
export const card = "blob flex min-h-36 flex-col items-center justify-center gap-1 break-words p-4 text-center font-bold transition hover:scale-[1.03]";
export const primary = "flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1FA88A] px-5 font-bold";
export function Header({ back, title, children }: { back?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        {back && <Link href={back} aria-label="Back" className="p-2"><ChevronLeft /></Link>}
        <h1 className="break-words text-2xl font-bold">{title}</h1>
      </div>
      {children}
    </div>
  );
}
export function Bar({ label, value }: { label: string; value: string }) {
  return <p className="flex justify-between gap-3 rounded-full bg-gradient-to-r from-[#2B2B2B] to-[#2A4C8F] px-4 py-2"><i className="font-bold">{label}</i><span className="text-right">{value}</span></p>;
}
