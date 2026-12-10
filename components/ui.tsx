import Link from "next/link";
import { ArrowRight, ChevronLeft } from "lucide-react";
import { Art } from "@/components/art";

/** Round glossy card (collections). Add "blob-coral", "blob-b" or "blob-c" for variety. */
export const card = "blob flex min-h-44 flex-col items-center justify-center gap-2 break-words p-6 text-center font-bold transition-transform active:scale-[0.97] motion-reduce:transform-none [@media(hover:hover)]:hover:scale-[1.03]";
export const primary = "btn btn-primary";
export const ghost = "btn btn-ghost";
export const rowCard = "flex w-full items-center gap-3 rounded-3xl border border-line/10 bg-surface p-3 text-left transition hover:border-line/30";

/** Round arrow chip for the main call to action. Use with className "btn btn-primary btn-go". */
export function Go() {
  return <span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-coral-ink text-coral"><ArrowRight size={18} /></span>;
}

const backLink = "icon-btn border border-line/20 bg-surface/60";

export function Header({ back, title, subtitle, children }: { back?: string; title: string; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-4 pt-2">
      <div className="flex min-w-0 items-start gap-3">
        {back && <Link href={back} aria-label="Back" className={`${backLink} mt-1`}><ChevronLeft size={22} /></Link>}
        <div className="min-w-0">
          <h1 className="break-words font-display text-4xl leading-[1.05] sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

/** Large pale panel with wave art, for the main pages. */
export function Hero({ back, title, subtitle, children }: { back?: string; title: string; subtitle?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative isolate overflow-hidden rounded-[2rem] border border-line/10 bg-tint p-6 sm:min-h-72 sm:p-10">
      <Art className="pointer-events-none absolute -right-8 -top-6 -z-10 h-48 w-72 sm:-right-2 sm:-top-2 sm:h-full sm:w-1/2" />
      <div className="space-y-4 pt-28 sm:max-w-[55%] sm:pt-2">
        {back && <Link href={back} aria-label="Back" className={backLink}><ChevronLeft size={22} /></Link>}
        <h1 className="break-words font-display text-4xl leading-[1.03] sm:text-6xl">{title}</h1>
        {subtitle && <div className="text-muted">{subtitle}</div>}
        {children && <div className="flex flex-wrap items-center gap-2 pt-2">{children}</div>}
      </div>
    </section>
  );
}

export function Bar({ label, value, tone }: { label: string; value: string; tone?: "green" | "rose" }) {
  return (
    <p className={`bar flex items-center justify-between gap-4 rounded-2xl px-4 py-3 text-sm ${tone ? `bar-${tone}` : ""}`}>
      <span className="text-muted">{label}</span><b className="break-words text-right font-bold">{value}</b>
    </p>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-[2rem] border border-dashed border-line/25 p-8 text-center">
      <p className="font-display text-2xl">{title}</p>
      {children && <p className="mt-1 text-muted">{children}</p>}
    </div>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number; tone?: "danger" }) {
  return (
    <div className="rounded-2xl border border-line/10 bg-surface px-4 py-3">
      <p className="text-xs text-muted">{label}</p>
      <p className={`font-display text-3xl leading-none ${tone === "danger" && value > 0 ? "text-danger" : ""}`}>{value}</p>
    </div>
  );
}
