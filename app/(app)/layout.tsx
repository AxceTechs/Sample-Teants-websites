import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AlertCircle, LayoutGrid, LogOut, Users } from "lucide-react";
import { Theme } from "@/components/theme";
import { requireSession } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  async function logout() {
    "use server";
    (await cookies()).delete("session");
    redirect("/login");
  }
  const item = "flex flex-col items-center gap-1 p-2 text-xs sm:flex-row sm:text-sm";
  return (
    <div className="mx-auto max-w-5xl px-4 pb-28 sm:pt-20">
      <nav className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-around border-t border-white/10 bg-[#0B1626] px-4 py-1 sm:bottom-auto sm:top-0 sm:justify-end sm:gap-6 print:hidden">
        <Link href="/" className="hidden font-bold sm:mr-auto sm:block">AJC Assets</Link>
        <Link href="/" className={item}><LayoutGrid size={20} />Collections</Link>
        <Link href="/tenants" className={item}><Users size={20} />Tenants</Link>
        <Link href="/arrears" className={item}><AlertCircle size={20} />Overdue</Link>
        <Theme className={item} />
        <form action={logout}><button className={item}><LogOut size={20} />Log out</button></form>
      </nav>
      <main className="space-y-6 pt-4">{children}</main>
    </div>
  );
}
