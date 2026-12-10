import Link from "next/link";
export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm place-items-center p-6 text-center">
      <div className="space-y-4">
        <h1 className="font-display text-5xl">Page not found</h1>
        <p className="text-muted">This page does not exist or was removed.</p>
        <Link href="/" className="btn btn-primary">Back to collections</Link>
      </div>
    </main>
  );
}
