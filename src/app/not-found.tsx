import Link from "next/link";
import { buttonStyles } from "@/lib/button-styles";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm text-brand-text">404</p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-ink">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-[15px] text-ink-muted">The link may be broken, or the page may have been removed.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/dashboard" className={buttonStyles()}>Go to dashboard</Link>
        <Link href="/" className={buttonStyles({ variant: "secondary" })}>Home</Link>
      </div>
    </main>
  );
}
