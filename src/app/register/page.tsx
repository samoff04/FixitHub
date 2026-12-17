"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input, PasswordInput } from "@/components/ui";
import { useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const strengthLabels = ["Too short", "Weak", "Fair", "Good", "Strong"];
const strengthColors = ["bg-rose-500", "bg-rose-500", "bg-amber-400", "bg-signal", "bg-signal"];

function passwordScore(password: string) {
  if (password.length < 8) return 0;
  let score = 1;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

function StrengthMeter({ password }: { password: string }) {
  if (!password) return null;
  const score = passwordScore(password);
  return (
    <div className="mt-2 flex items-center gap-3" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={cn("h-1 flex-1 rounded-full", i < score ? strengthColors[score] : "bg-line")} />
        ))}
      </div>
      <span className="text-xs text-ink-muted">{strengthLabels[score]}</span>
    </div>
  );
}

type FormState = { name: string; username: string; email: string; password: string };

function validate(form: FormState) {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (form.name.trim().length < 2) errors.name = "Enter your full name.";
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(form.username)) {
    errors.username = "Use 3–24 letters, numbers or underscores.";
  }
  if (form.password.length < 8) errors.password = "Use at least 8 characters.";
  return errors;
}

export default function RegisterPage() {
  const router = useRouter();
  const { push } = useToast();
  const [form, setForm] = useState<FormState>({ name: "", username: "", email: "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof FormState, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;

    const found = validate(form);
    setErrors(found);
    setFormError(null);
    if (Object.keys(found).length > 0) return;

    setLoading(true);
    try {
      await api("/api/auth/register", {
        method: "POST",
        body: {
          name: form.name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
        },
      });

      const res = await signIn("credentials", { email: form.email.trim(), password: form.password, redirect: false });
      if (!res || res.error) {
        push("Your account is ready. Sign in to continue.", "success");
        router.replace("/login");
        return;
      }

      router.replace("/profile/me?welcome=1");
      router.refresh();
    } catch (err) {
      setLoading(false);
      setFormError(err instanceof Error ? err.message : "We couldn't create your account.");
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes about a minute."
      headline="Stop building alone. Find your team."
      points={[
        "Discover teammates ranked by match score",
        "Open a team and fill the roles you're missing",
        "Join hackathons and events with your team",
      ]}
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-brand-text hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate={false}>
        {formError && (
          <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-700 dark:text-rose-300">
            {formError}
          </div>
        )}

        <Field label="Full name" htmlFor="name" error={errors.name}>
          <Input
            id="name"
            required
            autoComplete="off"
            placeholder="Your full name"
            disabled={loading}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
          />
        </Field>

        <Field label="Username" htmlFor="username" error={errors.username} hint="Letters, numbers and underscores.">
          <Input
            id="username"
            required
            autoComplete="off"
            placeholder="Choose a username"
            disabled={loading}
            value={form.username}
            onChange={(e) => update("username", e.target.value)}
          />
        </Field>

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@college.edu"
            disabled={loading}
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
          />
        </Field>

        <Field label="Password" htmlFor="password" error={errors.password}>
          <PasswordInput
            id="password"
            required
            autoComplete="new-password"
            placeholder="At least 8 characters"
            disabled={loading}
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
          />
          <StrengthMeter password={form.password} />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          {loading ? "Creating account" : "Create account"}
        </Button>
      </form>
    </AuthShell>
  );
}