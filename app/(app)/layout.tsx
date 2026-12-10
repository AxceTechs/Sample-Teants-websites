import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LogOut } from "lucide-react";
import { NavLinks } from "@/components/nav";
import { Theme } from "@/components/theme";
import { requireSession } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  async function logout() {
    "use server";
    (await cookies()).delete("session");
    redirect("/login");
  }
  return (
    <div className="mx-auto max-w-5xl px-4 pb-36 pt-4 sm:pb-16 sm:pt-28">
      <nav aria-label="Main" className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex w-[calc(100%-1.5rem)] max-w-5xl -translate-x-1/2 items-center justify-between gap-1 rounded-full border border-line/10 bg-surface/85 p-1.5 shadow-lift backdrop-blur-xl sm:bottom-auto sm:top-4 sm:gap-4 sm:pl-6 print:hidden">
        <Link href="/" className="hidden font-display text-2xl sm:block">AJC Assets</Link>
        <div className="flex flex-1 items-center justify-around sm:flex-none sm:gap-1"><NavLinks /></div>
        <div className="flex items-center">
          <Theme className="icon-btn" />
          <form action={logout}><button aria-label="Log out" className="icon-btn"><LogOut size={20} /></button></form>
        </div>
      </nav>
      <main className="space-y-6">{children}</main>
    </div>
  );
}
