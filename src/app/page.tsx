import Link from "next/link";
import Image from "next/image";
import { CalendarDays, MessageSquare, Radar, ShieldCheck, Users, Bell } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { TeamAssembly } from "@/components/team-assembly";
import { buttonStyles } from "@/lib/button-styles";

const features = [
  {
    icon: Radar,
    title: "Explainable team matching",
    body: "Every person and team gets a fit score with the reasons behind it: roles you're missing, skills you need, shared goals and overlapping time.",
  },
  {
    icon: Users,
    title: "Leader-approved teams",
    body: "People request to join, leaders review them ranked by fit, and invites work both ways. Nobody joins without a yes.",
  },
  {
    icon: CalendarDays,
    title: "Hackathon Team Builder",
    body: "Join an event, say you're looking for a team, and see the teams that need you and the people who complete yours.",
  },
  {
    icon: MessageSquare,
    title: "Realtime messaging",
    body: "Direct messages and team chat with typing indicators, so coordination happens where you matched.",
  },
  {
    icon: Bell,
    title: "Live notifications",
    body: "Get notified the moment someone sends a request, accepts yours, or joins your team.",
  },
  {
    icon: ShieldCheck,
    title: "Privacy and moderation",
    body: "Control who can see your profile, and report anyone behaving badly. Admins review every report.",
  },
];

const steps = [
  { title: "Build your profile", body: "Add your skills, the roles you play and what you want to achieve." },
  { title: "Get matched", body: "Browse ranked suggestions, filter by role or goal, and send connection requests." },
  { title: "Form a team and ship", body: "Open a team, fill the missing roles, join an event and start building." },
];

export default function LandingPage() {
  return (
    <div className="animate-fade-in">
      <PublicNav />

      <main>
        <section className="relative overflow-hidden">
          <div className="bg-grid pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
          <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-20 text-center md:pt-28">
            <span className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-muted">
              Built for college hackathons and project teams
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-ink md:text-6xl">
              Assemble the team that can <span className="text-brand-text">actually ship</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-ink-muted md:text-lg">
              FixitHub shows which roles your hackathon team is missing and ranks the people who fill them, then gives everyone a place to chat and sign up.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register" className={buttonStyles({ size: "lg" })}>
                Create your account
              </Link>
              <Link href="/login" className={buttonStyles({ variant: "secondary", size: "lg" })}>
                Sign in
              </Link>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-24">
          <TeamAssembly />
          <p className="mt-3 text-center text-xs text-ink-faint">Illustration: roles fill with the people who fit best.</p>
        </section>

        <section id="features" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24">
          <div className="mb-10 max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight text-ink">Everything a team needs in one place</h2>
            <p className="mt-3 text-ink-muted">
              From finding people to shipping together, without juggling group chats, spreadsheets and sign-up forms.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="bg-surface p-6">
                <span className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-raised text-brand-text">
                  <feature.icon size={17} />
                </span>
                <h3 className="text-sm font-medium text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24">
          <h2 className="mb-10 text-3xl font-semibold tracking-tight text-ink">How it works</h2>
          <ol className="grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t border-line pt-5">
                <span className="font-mono text-xs text-brand-text">Step {index + 1}</span>
                <h3 className="mt-2 text-base font-medium text-ink">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-24">
          <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-line bg-surface p-8 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-ink">Ready to find your team?</h2>
              <p className="mt-1.5 text-sm text-ink-muted">Create a profile in a minute and start matching.</p>
            </div>
            <Link href="/register" className={buttonStyles({ size: "lg" })}>
              Get started
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-line px-4 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 text-sm text-ink-faint sm:flex-row">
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