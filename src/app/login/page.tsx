"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AuthShell } from "@/components/auth-shell";
import { Button, Field, Input, PasswordInput } from "@/components/ui";

function resolveCallback(value: string | null) {
  if (!value) return "/dashboard";
  try {
    const url = new URL(value, window.location.origin);
    if (url.origin !== window.location.origin) return "/dashboard";
    return url.pathname + url.search;
  } catch {
    return "/dashboard";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Warm up the auth route so the first sign-in doesn't pay for it.
  useEffect(() => {
    fetch("/api/auth/csrf").catch(() => {});
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    const res = await signIn("credentials", { email: email.trim(), password, redirect: false });

    if (!res || res.error) {
      setLoading(false);
      setError("The email or password is incorrect.");
      return;
    }

    router.replace(resolveCallback(searchParams.get("callbackUrl")));
    router.refresh();
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Welcome back. Pick up where you left off."
      headline="Every strong project starts with the right team."
      points={[
        "Matched by skills, roles and goals",
        "Teams, events and chat in one workspace",
        "Realtime alerts when someone wants to work with you",
      ]}
      footer={
        <>
          New to FixitHub?{" "}
          <Link href="/register" className="text-brand-text hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-300">
            {error}
          </div>
        )}

        <Field label="Email" htmlFor="email">
          <Input
            id="email"
            type="email"
            required
            autoFocus
            autoComplete="email"
            placeholder="you@college.edu"
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </Field>

        <Field label="Password" htmlFor="password">
          <PasswordInput
            id="password"
            required
            autoComplete="current-password"
            placeholder="Your password"
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </Field>

        <Button type="submit" size="lg" className="w-full" loading={loading}>
          {loading ? "Signing in" : "Sign in"}
        </Button>
      </form>
    </AuthShell>
  );
}