import Link from "next/link";
import { requireSession } from "@/lib/auth";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireSession();
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16">
      <header className="flex items-center justify-between gap-3 py-4">
        <Link href="/" className="font-bold">AJC Assets</Link>
        <span className="truncate text-sm text-white/70">{user}</span>
      </header>
      <main className="space-y-6">{children}</main>
    </div>
  );
}
