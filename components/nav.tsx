"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, Building2, Home, Receipt, type LucideIcon, LayoutGrid, Users } from "lucide-react";
const items: { href: string; label: string; Icon: LucideIcon; match: string[]; phone?: boolean }[] = [
  { href: "/", label: "Home", Icon: Home, match: [] },
  { href: "/collections", label: "Collections", Icon: LayoutGrid, match: ["/houses"] },
  { href: "/apartments", label: "Apartments", Icon: Building2, match: [] },
  { href: "/tenants", label: "Tenants", Icon: Users, match: [] },
  { href: "/receipts", label: "Receipts", Icon: Receipt, match: [], phone: false },
  { href: "/arrears", label: "Unpaid rent", Icon: AlertCircle, match: [] },
];
/** "top" = links in the header bar. "tab" = icon tabs in the phone bottom bar. */
export function NavLinks({ variant }: { variant: "top" | "tab" }) {
  const path = usePathname();
  return items.filter((i) => variant === "top" || i.phone !== false).map(({ href, label, Icon, match }) => {
    const on = href === "/" ? path === "/" : path.startsWith(href) || match.some((m) => path.startsWith(m));
    const style = variant === "top"
      ? `flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm font-bold transition ${on ? "border-blue text-accent" : "border-transparent text-muted hover:text-ink"}`
      : `flex min-h-12 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-bold transition ${on ? "bg-blue text-white" : "text-muted"}`;
    return (
      <Link key={href} href={href} aria-current={on ? "page" : undefined} className={style}>
        <Icon size={variant === "top" ? 18 : 20} />{label}
      </Link>
    );
  });
}
