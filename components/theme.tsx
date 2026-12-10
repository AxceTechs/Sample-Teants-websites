"use client";
import { Moon, Sun } from "lucide-react";
export function Theme({ className }: { className: string }) {
  return (
    <button type="button" aria-label="Switch between light and dark mode" className={className}
      onClick={() => { localStorage.theme = document.documentElement.classList.toggle("light") ? "light" : "dark"; }}>
      <Sun size={20} className="light:hidden" /><Moon size={20} className="hidden light:block" />
    </button>
  );
}
