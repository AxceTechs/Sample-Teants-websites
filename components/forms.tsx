"use client";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";

export function Submit({ children, ask, quiet }: { children: React.ReactNode; ask?: string; quiet?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button disabled={pending} onClick={(e) => { if (ask && !confirm(ask)) e.preventDefault(); }}
      className={`btn sm:col-span-2 ${quiet ? "btn-quiet" : "btn-primary"}`}>
      {pending && <Loader2 size={18} className="animate-spin" />}{children}
    </button>
  );
}
export function ActionForm({ action, children, single }: { action: (error: string, form: FormData) => Promise<string>; children: React.ReactNode; single?: boolean }) {
  const ref = useRef<HTMLFormElement>(null);
  const [error, run] = useActionState(async (prev: string, form: FormData) => {
    const result = await action(prev, form);
    if (!result) ref.current?.closest("dialog")?.close();
    return result;
  }, "");
  return (
    <form ref={ref} action={run} className={`form grid gap-4 ${single ? "" : "sm:grid-cols-2"}`}>
      {children}
      {error && <p role="alert" className="rounded-2xl bg-danger/10 px-4 py-3 text-sm text-danger sm:col-span-2">{error}</p>}
    </form>
  );
}
