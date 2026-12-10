import "./globals.css";
import type { Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
const display = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display", display: "swap" });
const body = Manrope({ subsets: ["latin"], variable: "--font-body", display: "swap" });
export const metadata = { title: "AJC Assets" };
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#FDF8EA" }, { media: "(prefers-color-scheme: dark)", color: "#121419" }],
};
const themeScript = "try{var t=localStorage.theme;if(t==='light'||(!t&&matchMedia('(prefers-color-scheme: light)').matches))document.documentElement.classList.add('light')}catch{}";
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning className={`${display.variable} ${body.variable}`}><head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head><body>{children}</body></html>;
}
