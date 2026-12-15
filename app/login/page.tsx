"use client";
import { useActionState, useEffect, useState } from "react";
import { DoorOpen } from "lucide-react";
import { Art } from "@/components/art";
import { Theme } from "@/components/theme";
import { Go } from "@/components/ui";
import { login } from "./actions";
export default function Login() {
  const [error, action, pending] = useActionState(login, "");
  const [note, setNote] = useState("");
  useEffect(() => { if (new URLSearchParams(location.search).has("idle")) setNote("You were logged out to keep your data safe."); }, []);
  const field = "min-h-12 w-full rounded-full border-0 bg-white px-5 text-base text-slate-900 shadow-inner placeholder:text-slate-500 focus:outline-none focus:ring-4 focus:ring-white/40";
  return (
    <main className="relative isolate mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 overflow-x-clip p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Art className="pointer-events-none fixed -right-24 -top-20 -z-10 h-72 w-96 sm:right-0 sm:top-0 sm:h-[26rem] sm:w-[40rem]" />
      <Theme className="icon-btn absolute left-3 top-[max(0.75rem,env(safe-area-inset-top))] border border-line/20 bg-surface/60" />
      <div className="text-center">
        <p className="mb-2 flex items-center justify-center gap-2 font-display text-lg"><span className="sphere sphere-blue h-7 w-7" aria-hidden />AJC Assets</p>
        <h1 className="flex items-center justify-center gap-3 font-display text-5xl sm:text-6xl">Welcome <DoorOpen size={40} aria-hidden /></h1>
        <p className="mt-2 text-muted">Log in to manage your properties.</p>
      </div>
      <form action={action} className="blob w-full space-y-3 px-9 py-[4.5rem] sm:px-12">
        <input name="username" aria-label="Username" placeholder="Username" autoComplete="username" required className={field} />
        <input name="password" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password" required className={field} />
        <button disabled={pending} className="btn btn-primary btn-go w-full justify-between !pl-6">
          {pending ? <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-coral-ink border-t-transparent" role="status" aria-label="Logging in" /> : <><span>Log in</span><Go /></>}
        </button>
        {note && !error && <p role="status" className="rounded-full bg-black/30 px-4 py-2 text-center text-sm font-bold text-white">{note}</p>}
        {error && <p role="alert" className="rounded-full bg-black/30 px-4 py-2 text-center text-sm font-bold text-white">{error}</p>}
      </form>
    </main>
  );
}
