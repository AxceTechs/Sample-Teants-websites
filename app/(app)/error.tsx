"use client";
export default function Problem({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="panel space-y-3 text-center"><h1 className="font-display text-2xl">Something went wrong</h1><p className="text-muted">Nothing was lost. Please try again or go back.</p>
      <div className="flex justify-center gap-2"><button onClick={reset} className="btn btn-primary">Try again</button><button onClick={() => history.back()} className="btn btn-ghost">Go back</button></div></div>
  );
}
