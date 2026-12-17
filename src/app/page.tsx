import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Award, CalendarClock, Check, Lightbulb, MessageSquare, Target, UserCheck } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { FitRing } from "@/components/motion";
import { RoleChip } from "@/components/ui";
import { buttonStyles } from "@/lib/button-styles";

const roles = [
  { role: "frontend", detail: "React, TypeScript", filled: true },
  { role: "backend", detail: "Node.js, PostgreSQL", filled: true },
  { role: "designer", detail: "3 candidates ranked", filled: false },
  { role: "ml", detail: "Open", filled: false },
];

const steps = [
  { title: "Join an event", body: "Register for a hackathon or project sprint and say whether you're looking for a team." },
  { title: "Review ranked matches", body: "Teams and people are ordered by how well they fill each other's gaps, with the reasons shown." },
  { title: "Request, approve, build", body: "Leaders approve who joins. Capacity is enforced, and the team chat opens as soon as you're in." },
];

const weights = [
  { label: "Skills you add", value: 35 },
  { label: "Roles you bring", value: 25 },
  { label: "Shared goals", value: 20 },
  { label: "Overlapping availability", value: 20 },
];

const features = [
  { icon: Target, title: "Team Builder", body: "See which roles and skills a team still needs, and get ranked candidates for exactly those gaps." },
  { icon: UserCheck, title: "Approval-based joining", body: "Applications and invites go through the leader. Team size limits are enforced when someone is accepted." },
  { icon: MessageSquare, title: "Realtime team chat", body: "A private room per team with typing indicators. Access follows membership, checked on the server." },
  { icon: Lightbulb, title: "Idea board", body: "Pitch an idea for an event, see who would build it, and turn the most popular one into a team." },
  { icon: CalendarClock, title: "Chemistry and meeting times", body: "A team score for role balance and goals, plus the hours when everyone is actually free." },
  { icon: Award, title: "Peer endorsements", body: "Teammates endorse each other for traits like reliability. Only people who shared a team can." },
];

const faqs = [
  { q: "How is the fit score calculated?", a: "It combines the skills you would add, the roles you bring that a team lacks, shared goals and overlapping availability. Each score lists the reasons behind it, so you can judge it yourself." },
  { q: "Can anyone join a team?", a: "No. You send a request, or a leader invites you, and the leader decides. A team can't go over its size limit." },
  { q: "Who can see my profile and availability?", a: "You choose. Settings let you make your profile private and hide your availability. Your timezone is only used to find meeting times and is never shown to others." },
  { q: "What happens when an event ends?", a: "Teams become read-only. Your connections, endorsements and profile stay with you." },
];

function ProductPanel() {
  return (
    <div className="rounded-2xl bg-surface p-6 shadow-pop" role="img" aria-label="Example of a team's open roles and its top-ranked candidate">
      <div className="flex items-end justify-between">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-faint">Team coverage</p>
          <p className="mt-2 font-display text-4xl font-semibold leading-none tracking-tight text-ink">
            50<span className="text-xl text-ink-faint">%</span>
          </p>
        </div>
        <p className="text-xs text-ink-faint">2 of 4 roles filled</p>
      </div>

      <div className="mt-4 flex gap-1.5" aria-hidden>
        {roles.map((r) => (
          <span key={r.role} className={`h-1.5 flex-1 rounded-full ${r.filled ? "bg-signal" : "bg-line-strong"}`} />
        ))}
      </div>

      <ul className="mt-5 divide-y divide-line">
        {roles.map((r) => (
          <li key={r.role} className="flex items-center justify-between gap-3 py-3">
            <div className="flex items-center gap-3">
              <RoleChip role={r.role} />
              <span className="text-[13px] text-ink-muted">{r.detail}</span>
            </div>
            {r.filled ? (
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                <Check size={13} /> Filled
              </span>
            ) : (
              <span className="text-xs font-medium text-amber-700 dark:text-amber-300">Open</span>
            )}
          </li>
        ))}
      </ul>

      <div className="mt-2 rounded-xl bg-raised p-4">
        <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-ink-faint">Top match for Designer</p>
        <div className="mt-3 flex items-center gap-4">
          <FitRing value={88} size={52} stroke={4} />
          <ul className="space-y-1 text-[13px] text-ink-muted">
            <li>Fills a role you&apos;re hiring for</li>
            <li>Knows Figma and UI/UX</li>
            <li>Free on the same weekends</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="overflow-x-clip">
      <PublicNav />

      <main id="main">
        <section className="relative">
          <div className="bg-grid pointer-events-none absolute inset-x-0 top-0 h-[640px] opacity-70 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-4 pb-24 pt-36 md:pt-44 lg:grid-cols-[1.05fr_1fr]">
            <div>
              <p className="inline-block rounded-full border border-line-strong bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
                For college hackathons and student projects
              </p>
              <h1 className="mt-6 font-display text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink md:text-[3.75rem]">
                Build your team around the roles you&apos;re missing.
              </h1>
              <p className="mt-6 max-w-lg text-[17px] leading-relaxed text-ink-muted">
                FixitHub ranks teammates and teams by skills, roles, goals and availability, shows why each one fits, and lets leaders decide who joins.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link href="/register" className={buttonStyles({ size: "lg" })}>
                  Create your account <ArrowRight size={16} />
                </Link>
                <Link href="/login" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                  Sign in
                </Link>
              </div>
            </div>

            <ProductPanel />
          </div>

          <div className="relative mx-auto max-w-6xl px-4 pb-24">
            <dl className="grid gap-8 border-t border-line pt-8 md:grid-cols-3">
              {[
                ["Explainable matching", "Every score lists the reasons behind it."],
                ["Leader-approved teams", "Requests and invites go through the team leader."],
                ["Realtime by default", "Chat, requests and idea boards update live."],
              ].map(([title, body]) => (
                <div key={title}>
                  <dt className="text-sm font-semibold text-ink">{title}</dt>
                  <dd className="mt-1 text-sm text-ink-muted">{body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-28">
          <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-text">How it works</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">From a registration to a full roster.</h2>
            </div>
            <ol className="grid gap-px overflow-hidden rounded-2xl bg-line md:grid-cols-3">
              {steps.map((s, i) => (
                <li key={s.title} className="bg-surface p-6">
                  <span className="font-mono text-sm text-ink-faint">0{i + 1}</span>
                  <h3 className="mt-8 font-display text-lg font-semibold tracking-tight text-ink">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-28">
          <div className="grid items-center gap-12 rounded-3xl bg-surface p-8 shadow-card ring-1 ring-ink/[0.06] md:p-12 lg:grid-cols-2">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-text">Matching</p>
              <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">A score you can read, not just trust.</h2>
              <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-muted">
                Fit is built from four signals with fixed weights. Next to each score you see which signals drove it, so you know whether to reach out.
              </p>
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-ink-faint">How a match is weighted</p>
              <ul className="mt-5 space-y-5">
                {weights.map((w) => (
                  <li key={w.label}>
                    <div className="flex justify-between text-sm">
                      <span className="text-ink">{w.label}</span>
                      <span className="font-mono text-ink-muted">{w.value}%</span>
                    </div>
                    <div className="mt-2 h-1.5 rounded-full bg-raised">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${(w.value / 35) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-28">
          <div className="max-w-xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-text">Features</p>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight text-ink md:text-4xl">Everything between &ldquo;looking for a team&rdquo; and the demo.</h2>
          </div>
          <div className="mt-12 grid gap-x-10 gap-y-10 border-t border-line pt-10 md:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title}>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <Icon size={18} />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-3xl scroll-mt-28 px-4 pb-28">
          <h2 className="font-display text-3xl font-semibold tracking-tight text-ink">Questions</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-ink">
                  {f.q}
                  <span className="text-ink-faint transition-transform group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <div className="flex flex-col items-start justify-between gap-8 rounded-3xl bg-ink p-10 md:flex-row md:items-center md:p-14">
            <h2 className="max-w-lg font-display text-3xl font-semibold leading-tight tracking-tight text-ink-on md:text-4xl">Your next team is already registered.</h2>
            <Link href="/register" className="inline-flex h-12 items-center gap-2 rounded-xl bg-surface px-6 text-[15px] font-semibold text-ink transition-opacity hover:opacity-90">
              Get started <ArrowRight size={16} />
            </Link>
          </div>
        </section>
      </main>

      <footer className="px-4 pb-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 border-t border-line pt-8 text-sm text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <span className="flex items-center gap-2 text-ink-muted">
            <Image src="/logo.png" alt="" width={18} height={18} className="rounded" />
            FixitHub
          </span>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <Link href="/login" className="hover:text-ink">Sign in</Link>
            <Link href="/register" className="hover:text-ink">Create account</Link>
          </nav>
          <span>© {new Date().getFullYear()} FixitHub</span>
        </div>
      </footer>
    </div>
  );
}
