"use client";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

export function Submit({ children, ask }: { children: React.ReactNode; ask?: string }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} onClick={(e) => { if (ask && !confirm(ask)) e.preventDefault(); }}
      className="flex min-h-11 items-center justify-center gap-2 rounded-full bg-white px-5 font-bold text-black disabled:opacity-60">
      {pending && <Loader2 size={18} className="animate-spin" />}{children}
    </button>
  );
}
export function ActionForm({ action, children }: { action: (error: string, form: FormData) => Promise<string>; children: React.ReactNode }) {
  const [error, run] = useActionState(action, "");
  return (
    <form action={run} className="grid gap-3 sm:grid-cols-2">
      {children}
      <p role="alert" className="text-red-400 sm:col-span-2">{error}</p>
    </form>
  );
}
