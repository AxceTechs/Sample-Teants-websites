import { Loader2 } from "lucide-react";
export default function Loading() {
  return <div role="status" aria-label="Loading" className="grid min-h-[50vh] place-items-center text-muted"><Loader2 size={36} className="animate-spin" /></div>;
}
