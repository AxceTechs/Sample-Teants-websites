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
  const date = new Date().toLocaleDateString("en-GB", { timeZone: "Africa/Douala", weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (
    <>
      <div className="hidden bg-navy text-navy-ink sm:block print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-1 text-xs">
          <span>{date}</span>
          <Theme className="inline-grid h-9 w-9 place-items-center rounded-full transition hover:bg-white/10" />
        </div>
      </div>
      <header className="sticky top-0 z-20 border-b border-line/10 bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5 font-display text-xl">
            <span className="sphere sphere-blue h-8 w-8" aria-hidden />AJC Assets
          </Link>
          <nav aria-label="Main" className="hidden items-center sm:flex"><NavLinks variant="top" /></nav>
          <div className="flex items-center gap-1">
            <Theme className="icon-btn sm:hidden" />
            <form action={logout}><button aria-label="Log out" className="btn btn-blue !min-h-10 !px-4 text-sm"><LogOut size={18} /><span className="hidden sm:inline">Log out</span></button></form>
          </div>
        </div>
      </header>
      <nav aria-label="Sections" className="fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-20 flex w-[calc(100%-1.5rem)] max-w-md -translate-x-1/2 items-center gap-1 rounded-full border border-line/10 bg-surface/90 p-1.5 shadow-lift backdrop-blur-xl sm:hidden print:hidden"><NavLinks variant="tab" /></nav>
      <div className="mx-auto max-w-6xl px-4 pb-32 pt-6 sm:pb-16 sm:pt-8">
        <main className="space-y-6">{children}</main>
      </div>
    </>
  );
}
