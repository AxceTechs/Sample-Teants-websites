"use client";
import { useActionState } from "react";
import { DoorOpen } from "lucide-react";
import { login } from "./actions";
export default function Login() {
  const [error, action, pending] = useActionState(login, "");
  const field = "w-full rounded-full bg-black/40 px-4 py-2";
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col items-center justify-center gap-8 p-6">
      <h1 className="flex items-center gap-3 text-4xl font-bold">Welcome <DoorOpen size={40} /></h1>
      <form action={action} className="blob w-full space-y-3 px-12 py-16">
        <input name="username" aria-label="Username" placeholder="Username" required className={field} />
        <input name="password" type="password" aria-label="Password" placeholder="Password" required className={field} />
        <button disabled={pending} className="w-full rounded-full bg-white py-2 font-bold text-black">{pending ? <span className="mx-auto block h-6 w-6 animate-spin rounded-full border-2 border-black border-t-transparent" aria-label="Logging in" /> : "Log in"}</button>
        <p role="alert" className="text-center text-red-300">{error}</p>
      </form>
    </main>
  );
}
