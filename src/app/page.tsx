import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, MessageSquare, ShieldCheck, UserCheck } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { TeamAssembly } from "@/components/team-assembly";
import { FitRing } from "@/components/motion";
import { Eyebrow, RoleChip } from "@/components/ui";
import { buttonStyles } from "@/lib/button-styles";

const steps = [
  { n: "01", title: "Join an event", body: "Register for a hackathon and say whether you're looking for a team. One line about what you want to build is enough." },
  { n: "02", title: "See who fits and why", body: "Teams and people are ranked by roles, skills, goals and overlapping time. Every score shows the reasons behind it." },
  { n: "03", title: "Request, approve, ship", body: "Leaders approve requests or send invites. Capacity and one-team-per-event are enforced, and the team chat opens on join." },
];

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <PublicNav />

      <main>
        <section className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-24 pt-36 md:pt-44 lg:grid-cols-[1.05fr_1fr]">
          <div className="animate-fade-in">
            <Eyebrow className="mb-6">For college hackathons and project teams</Eyebrow>
            <h1 className="font-display text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.035em] text-ink md:text-[4.25rem]">
              Build the team
              <br />
              before the clock
              <br />
              <span className="text-brand">starts.</span>
            </h1>
            <p className="mt-6 max-w-md text-[17px] leading-relaxed text-ink-muted">
              FixitHub shows which roles your hackathon team is missing, ranks the people who fill them, and lets leaders
              approve who joins.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link href="/register" className={buttonStyles({ size: "lg" })}>
                Create your account <ArrowRight size={16} />
              </Link>
              <Link href="/login" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                Sign in
              </Link>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-faint">
              {["Explainable fit scores", "Leader-approved teams", "Realtime team chat"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check size={14} className="text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative animate-fade-in [animation-delay:120ms]">
            <div className="pointer-events-none absolute -inset-6 -z-10 rounded-[2rem] bg-brand/[0.06] blur-3xl" />
            <div className="[transform:perspective(1400px)_rotateY(-6deg)_rotateX(2deg)] transition-transform duration-700 hover:[transform:perspective(1400px)_rotateY(0deg)_rotateX(0deg)]">
              <TeamAssembly />
            </div>
            <div className="absolute -bottom-6 -left-4 hidden animate-float items-center gap-3 rounded-2xl bg-white p-3.5 shadow-float sm:flex md:-left-12">
              <FitRing value={88} size={44} stroke={4} />
              <div>
                <p className="text-[13px] font-bold text-ink">Strong fit for ML / AI</p>
                <p className="max-w-[200px] text-xs leading-snug text-ink-muted">Brings Python and PyTorch your team doesn&apos;t cover</p>
              </div>
            </div>
            <div className="absolute -right-2 -top-6 hidden animate-float items-center gap-2 rounded-full bg-white px-4 py-2.5 shadow-float [animation-delay:-3s] sm:flex md:-right-6">
              <span className="live-dot h-2 w-2 rounded-full bg-emerald-500" />
              <p className="text-[13px] font-bold text-ink">New join request</p>
            </div>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-28">
          <div className="mb-12 max-w-xl">
            <Eyebrow className="mb-4">How it works</Eyebrow>
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">
              From &ldquo;anyone want to team up?&rdquo; to a full roster.
            </h2>
          </div>
          <ol className="grid gap-px overflow-hidden rounded-3xl bg-ink/[0.07] md:grid-cols-3">
            {steps.map((s) => (
              <li key={s.n} className="bg-surface p-8">
                <span className="font-mono text-sm text-brand-text">{s.n}</span>
                <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-ink">{s.title}</h3>
                <p className="mt-2.5 text-[15px] leading-relaxed text-ink-muted">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-28">
          <div className="mb-12 max-w-xl">
            <Eyebrow className="mb-4">What's inside</Eyebrow>
            <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">
              Matching you can explain, and teams you control.
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-6">
            <div className="spot rounded-3xl bg-surface p-7 shadow-card ring-1 ring-ink/[0.07] md:col-span-4">
              <Eyebrow>Explainable fit</Eyebrow>
              <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">A score, and the reasons behind it</h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">
                Fit combines the roles you&apos;re missing, skills you need, shared goals and overlapping availability.
              </p>
              <div className="mt-7 flex items-center gap-5 rounded-2xl bg-raised p-5">
                <FitRing value={88} size={64} stroke={5} />
                <ul className="space-y-1.5 text-[13px] text-ink-muted">
                  {["Fills Design, a role you're hiring for", "Knows Figma and UI/UX", "Same goal: Hackathons", "Free on weekends"].map((r) => (
                    <li key={r} className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-brand" /> {r}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="spot rounded-3xl bg-surface p-7 shadow-card ring-1 ring-ink/[0.07] md:col-span-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-text"><UserCheck size={19} /></span>
              <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-ink">Leader-approved</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
                Nobody joins without a yes. Requests and invites are checked against capacity in one transaction.
              </p>
            </div>

            <div className="spot rounded-3xl bg-surface p-7 shadow-card ring-1 ring-ink/[0.07] md:col-span-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand-text"><MessageSquare size={19} /></span>
              <h3 className="mt-6 font-display text-xl font-semibold tracking-tight text-ink">Realtime team chat</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
                The chat opens when you join and closes to you if you leave. Rooms are verified on the server.
              </p>
            </div>

            <div className="spot rounded-3xl bg-surface p-7 shadow-card ring-1 ring-ink/[0.07] md:col-span-4">
              <Eyebrow>Team Builder</Eyebrow>
              <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">See the gap, then fill it</h3>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink-muted">
                Each team shows which roles and skills are still open. Leaders get ranked recruits for exactly those gaps.
              </p>
              <div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs">
                {[
                  ["frontend", true],
                  ["backend", true],
                  ["designer", false],
                ].map(([role, covered]) => (
                  <div key={String(role)} className={`rounded-xl px-3 py-3 ${covered ? "bg-raised" : "border border-dashed border-line-strong"}`}>
                    <RoleChip role={String(role)} />
                    <p className={`mt-2 font-bold ${covered ? "text-emerald-700" : "text-amber-700"}`}>{covered ? "Covered" : "Open"}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="spot flex items-start gap-4 rounded-3xl bg-surface p-7 shadow-card ring-1 ring-ink/[0.07] md:col-span-6">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text"><ShieldCheck size={19} /></span>
              <div>
                <h3 className="font-display text-xl font-semibold tracking-tight text-ink">Privacy and moderation</h3>
                <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-muted">
                  Choose who can see your profile and availability. Report anyone behaving badly; admins review every report.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-28">
          <div className="relative overflow-hidden rounded-3xl bg-surface p-10 shadow-card ring-1 ring-ink/[0.08] md:p-14">
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:radial-gradient(circle_at_80%_0%,black,transparent_65%)]" />
            <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-end">
              <h2 className="max-w-lg font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">
                Your next hackathon team is already registered.
              </h2>
              <Link href="/register" className={buttonStyles({ variant: "accent", size: "lg" })}>
                Get started <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="px-4 pb-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 border-t border-ink/[0.07] pt-8 text-sm text-ink-faint sm:flex-row">
          <span className="flex items-center gap-2">
            <Image src="/logo.png" alt="" width={18} height={18} className="rounded" />
            FixitHub
          </span>
          <span>© {new Date().getFullYear()} FixitHub</span>
        </div>
      </footer>
    </div>
  );
}
