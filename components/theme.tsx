"use client";
import { SunMoon } from "lucide-react";
export function Theme({ className }: { className: string }) {
  return <button type="button" className={className} onClick={() => { localStorage.theme = document.documentElement.classList.toggle("light") ? "light" : "dark"; }}><SunMoon size={20} />Theme</button>;
}
