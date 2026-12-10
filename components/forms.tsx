"use client";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

export function Submit({ children, ask, quiet }: { children: React.ReactNode; ask?: string; quiet?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} onClick={(e) => { if (ask && !confirm(ask)) e.preventDefault(); }}
      className={`flex min-h-11 items-center justify-center gap-2 rounded-full px-5 font-bold disabled:opacity-60 ${quiet ? "text-red-400" : "bg-white text-black"}`}>
      {pending && <Loader2 size={18} className="animate-spin" />}{children}
    </button>
  );
}
export function ActionForm({ action, children }: { action: (error: string, form: FormData) => Promise<string>; children: React.ReactNode }) {
  const ref = useRef<HTMLFormElement>(null);
  const [error, run] = useActionState(async (prev: string, form: FormData) => {
    const result = await action(prev, form);
    if (!result) ref.current?.closest("dialog")?.close();
    return result;
  }, "");
  return (
    <form ref={ref} action={run} className="grid gap-3 sm:grid-cols-2">
      {children}
      <p role="alert" className="text-red-400 sm:col-span-2">{error}</p>
    </form>
  );
}
