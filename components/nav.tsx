"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertCircle, LayoutGrid, Users } from "lucide-react";
const items = [
  { href: "/", label: "Collections", Icon: LayoutGrid, match: ["/collections", "/houses"] },
  { href: "/tenants", label: "Tenants", Icon: Users, match: [] },
  { href: "/arrears", label: "Overdue", Icon: AlertCircle, match: [] },
];
export function NavLinks() {
  const path = usePathname();
  return items.map(({ href, label, Icon, match }) => {
    const on = href === "/" ? path === "/" || match.some((m) => path.startsWith(m)) : path.startsWith(href);
    return (
      <Link key={href} href={href} aria-current={on ? "page" : undefined}
        className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full px-3 text-[11px] font-medium transition sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ${on ? "bg-ink text-canvas" : "text-muted hover:text-ink"}`}>
        <Icon size={20} />{label}
      </Link>
    );
  });
}
