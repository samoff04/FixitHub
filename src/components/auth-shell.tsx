import Link from "next/link";
import Image from "next/image";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

function Logo() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5" aria-label="FixitHub home">
      <Image src="/logo.png" alt="" width={28} height={28} className="rounded-md" priority />
      <span className="text-[15px] font-semibold tracking-tight text-ink">FixitHub</span>
    </Link>
  );
}

export function AuthShell({
  title,
  subtitle,
  headline,
  points,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  headline: string;
  points: string[];
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen animate-fade-in lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-10 lg:flex">
        <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="relative">
          <Logo />
        </div>
        <div className="relative max-w-md">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-ink">{headline}</h2>
          <ul className="mt-8 space-y-3">
            {points.map((point) => (
              <li key={point} className="flex items-start gap-3 text-sm text-ink-muted">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-text">
                  <Check size={12} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-ink-faint">© {new Date().getFullYear()} FixitHub</p>
      </aside>

      <section className="flex flex-col px-4 py-8 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
          <p className="mt-1.5 text-sm text-ink-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-ink-muted">{footer}</div>
        </div>
      </section>
    </main>
  );
}