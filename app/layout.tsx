import "./globals.css";
import { DM_Sans } from "next/font/google";
const font = DM_Sans({ subsets: ["latin"] });
export const metadata = { title: "AJC Assets" };
export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{ __html: "try{if(localStorage.theme==='light')document.documentElement.classList.add('light')}catch{}" }} /></head><body className={font.className}>{children}</body></html>;
}
