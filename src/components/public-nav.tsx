import Link from "next/link";
import Image from "next/image";
import { buttonStyles } from "@/lib/button-styles";
import { ThemeToggle } from "./theme";

export function PublicNav() {
  return (
    <header className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="pointer-events-auto flex h-14 w-full max-w-3xl animate-nav-in items-center justify-between rounded-2xl bg-surface/90 pl-4 pr-2 shadow-float backdrop-blur-xl">
        <Link href="/" className="flex items-center gap-2.5" aria-label="FixitHub home">
          <Image src="/logo.png" alt="" width={28} height={28} className="rounded-lg" priority />
          <span className="font-display text-[15px] font-semibold tracking-tight text-ink">FixitHub</span>
        </Link>

        <nav aria-label="Site" className="hidden items-center gap-7 text-[13px] font-medium text-ink-muted md:flex">
          <a href="#how" className="transition-colors hover:text-ink">How it works</a>
          <a href="#features" className="transition-colors hover:text-ink">Features</a>
          <a href="#faq" className="transition-colors hover:text-ink">FAQ</a>
        </nav>

        <div className="flex items-center gap-1.5">
          <ThemeToggle />
          <Link href="/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>Sign in</Link>
          <Link href="/register" className={buttonStyles({ variant: "primary", size: "sm" })}>Get started</Link>
        </div>
      </div>
    </header>
  );
}
