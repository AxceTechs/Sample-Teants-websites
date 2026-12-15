"use client";
import { useEffect, useRef, useState } from "react";
/** Logs out after `minutes` without activity. Warns one minute before. */
export function IdleGuard({ minutes }: { minutes: number }) {
  const last = useRef(Date.now()), pinged = useRef(Date.now()), warnRef = useRef(false);
  const [warn, setWarn] = useState(false);
  const ping = () => { pinged.current = Date.now(); fetch("/session", { cache: "no-store" }).catch(() => {}); };
  const stay = () => { last.current = Date.now(); warnRef.current = false; setWarn(false); ping(); };
  useEffect(() => {
    const mark = () => { if (!warnRef.current) last.current = Date.now(); };
    const events = ["mousemove", "keydown", "touchstart", "click", "scroll"];
    events.forEach((e) => addEventListener(e, mark, { passive: true }));
    const timer = setInterval(() => {
      const idle = (Date.now() - last.current) / 60000;
      if (idle >= minutes) { location.href = "/session/logout?idle=1"; return; }
      if (idle >= minutes - 1 && !warnRef.current) { warnRef.current = true; setWarn(true); }
      if (!warnRef.current && last.current > pinged.current && Date.now() - pinged.current > 60000) ping();
    }, 5000);
    return () => { events.forEach((e) => removeEventListener(e, mark)); clearInterval(timer); };
  }, [minutes]);
  if (!warn) return null;
  return (
    <div role="alertdialog" aria-label="Logging out soon" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
      <div className="panel max-w-sm space-y-3 text-center"><p className="font-bold">You will be logged out in 1 minute.</p><button autoFocus onClick={stay} className="btn btn-primary w-full">Stay logged in</button></div>
    </div>
  );
}
