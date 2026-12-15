"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, Building2, Home, LayoutGrid, Menu, Receipt, Users, X, type LucideIcon } from "lucide-react";
type Item = { href: string; label: string; short?: string; Icon: LucideIcon; match?: string[] };
const home: Item = { href: "/", label: "Home", Icon: Home };
const sections: Item[] = [
  { href: "/collections", label: "Collections", short: "Houses", Icon: LayoutGrid, match: ["/houses"] },
  { href: "/apartments", label: "Apartments", short: "Flats", Icon: Building2 },
  { href: "/tenants", label: "Tenants", Icon: Users },
  { href: "/receipts", label: "Receipts", Icon: Receipt },
  { href: "/arrears", label: "Unpaid rent", short: "Unpaid", Icon: AlertCircle },
];
const useOn = () => { const path = usePathname(); return (i: Item) => (i.href === "/" ? path === "/" : path.startsWith(i.href) || !!i.match?.some((m) => path.startsWith(m))); };
/** Home link in the top bar. */
export function HomeLink() {
  const on = useOn()(home);
  return <Link href="/" aria-current={on ? "page" : undefined} className={`hidden min-h-10 items-center gap-2 rounded-full px-4 text-sm font-bold transition sm:flex ${on ? "bg-blue text-white" : "text-muted hover:text-ink"}`}><Home size={18} />Home</Link>;
}
/** Vertical bar at the left middle. It opens over the page, so nothing else changes size. */
export function SideNav() {
  const [open, setOpen] = useState(false), on = useOn();
  return (
    <nav aria-label="Sections" className="fixed left-3 top-1/2 z-30 hidden -translate-y-1/2 sm:block print:hidden">
      <div className={`flex flex-col gap-1 rounded-[2rem] border border-line/10 bg-surface/95 p-1.5 shadow-lift backdrop-blur-xl transition-[width] duration-200 ${open ? "w-52" : "w-14"}`}>
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)} className="icon-btn">{open ? <X size={20} /> : <Menu size={20} />}</button>
        {sections.map((i) => (
          <Link key={i.href} href={i.href} onClick={() => setOpen(false)} aria-current={on(i) ? "page" : undefined} title={i.label}
            className={`flex min-h-11 items-center gap-3 rounded-full text-sm font-bold transition ${open ? "px-3" : "justify-center"} ${on(i) ? "bg-blue text-white" : "text-muted hover:text-ink"}`}>
            <i.Icon size={20} className="shrink-0" /><span className={open ? "" : "sr-only"}>{i.label}</span>
          </Link>))}
      </div>
    </nav>
  );
}
/** Phone bottom bar: Home plus the five sections. */
export function TabNav() {
  const on = useOn();
  return [home, ...sections].map((i) => (
    <Link key={i.href} href={i.href} aria-current={on(i) ? "page" : undefined} className={`flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10px] font-bold transition ${on(i) ? "bg-blue text-white" : "text-muted"}`}><i.Icon size={19} />{i.short ?? i.label}</Link>));
}
