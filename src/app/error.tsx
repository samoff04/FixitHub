"use client";

import { useEffect } from "react";
import { buttonStyles } from "@/lib/button-styles";

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm text-rose-700 dark:text-rose-300">Something went wrong</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">We couldn&apos;t load this page</h1>
      <p className="mt-2 text-[15px] text-ink-muted">It&apos;s on our side. Try again, and if it keeps happening, come back in a few minutes.</p>
      {error.digest && <p className="mt-3 font-mono text-xs text-ink-faint">Reference {error.digest}</p>}
      <button type="button" onClick={reset} className={buttonStyles({ className: "mt-8" })}>
        Try again
      </button>
    </main>
  );
}
