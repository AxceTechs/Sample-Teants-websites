"use client";
import { useActionState } from "react";
import { ArrowRight, DoorOpen } from "lucide-react";
import { Theme } from "@/components/theme";
import { login } from "./actions";
export default function Login() {
  const [error, action, pending] = useActionState(login, "");
  const field = "min-h-12 w-full rounded-full border border-white/10 bg-black/30 px-5 text-base text-white placeholder:text-white/60 focus:border-white/60 focus:outline-none light:bg-white/50 light:text-black light:placeholder:text-black/55 light:border-black/10";
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-sm flex-col items-center justify-center gap-8 p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Theme className="icon-btn absolute right-4 top-[max(1rem,env(safe-area-inset-top))] border border-line/15" />
      <div className="text-center">
        <p className="mb-3 text-sm tracking-[0.3em] text-muted">AJC ASSETS</p>
        <h1 className="flex items-center justify-center gap-3 font-display text-5xl">Welcome <DoorOpen size={40} aria-hidden /></h1>
        <p className="mt-2 text-muted">Log in to manage your properties.</p>
      </div>
      <form action={action} className="blob w-full space-y-3 px-8 py-14 sm:px-12 sm:py-16">
        <input name="username" aria-label="Username" placeholder="Username" autoComplete="username" required className={field} />
        <input name="password" type="password" aria-label="Password" placeholder="Password" autoComplete="current-password" required className={field} />
        <button disabled={pending} className="btn btn-primary btn-go w-full justify-between !pl-6">
          {pending ? <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-canvas border-t-transparent" role="status" aria-label="Logging in" /> : <><span>Log in</span><span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-canvas text-ink"><ArrowRight size={18} /></span></>}
        </button>
        <p role="alert" className="min-h-5 text-center text-sm font-semibold">{error}</p>
      </form>
    </main>
  );
}
