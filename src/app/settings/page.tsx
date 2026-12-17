"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { signOut, useSession } from "next-auth/react";
import { Page } from "@/components/page-shell";
import { ThemeSelector } from "@/components/theme";
import { Badge, Button, Card, Field, PageHeader, PasswordInput, Select, Skeleton, Toggle } from "@/components/ui";
import { useToast } from "@/components/providers";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { buttonStyles } from "@/lib/button-styles";

type Form = { pushNotifications: boolean; profileVisibility: "public" | "connections" | "private" };

function normalize(settings: any): Form {
  return {
    pushNotifications: settings?.pushNotifications ?? true,
    profileVisibility: settings?.profileVisibility === "private" ? "private" : settings?.profileVisibility === "connections" ? "connections" : "public",
  };
}

function SecurityCard() {
  const { push } = useToast();
  const [cur, setCur] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [delPw, setDelPw] = useState("");
  const [delOpen, setDelOpen] = useState(false);
  const [delBusy, setDelBusy] = useState(false);

  async function changePassword() {
    if (next.length < 8) return push("New password must be at least 8 characters.", "error");
    setBusy(true);
    try {
      await api("/api/account/password", { method: "POST", body: { currentPassword: cur, newPassword: next } });
      push("Password updated.", "success");
      setCur("");
      setNext("");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not update the password.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    setDelBusy(true);
    try {
      await api("/api/account", { method: "DELETE", body: { password: delPw } });
      await signOut({ callbackUrl: "/" });
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not delete the account.", "error");
      setDelBusy(false);
    }
  }

  return (
    <Card className="mt-4 space-y-5">
      <h2 className="text-sm font-medium text-ink">Security</h2>
      <div className="grid max-w-md gap-4">
        <Field label="Current password" htmlFor="pw-cur"><PasswordInput id="pw-cur" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} /></Field>
        <Field label="New password" htmlFor="pw-new" hint="At least 8 characters."><PasswordInput id="pw-new" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} /></Field>
        <div><Button variant="secondary" size="sm" loading={busy} disabled={!cur || !next} onClick={changePassword}>Update password</Button></div>
      </div>
      <div className="border-t border-line pt-4">
        <p className="text-sm font-medium text-ink">Delete account</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">Permanently removes your profile, messages and memberships. This can't be undone.</p>
        {delOpen ? (
          <div className="mt-3 grid max-w-md gap-3">
            <PasswordInput aria-label="Confirm with your password" placeholder="Confirm with your password" autoComplete="current-password" value={delPw} onChange={(e) => setDelPw(e.target.value)} />
            <div className="flex gap-2">
              <Button variant="danger" size="sm" loading={delBusy} disabled={!delPw} onClick={deleteAccount}>Delete my account</Button>
              <Button variant="ghost" size="sm" onClick={() => { setDelOpen(false); setDelPw(""); }}>Cancel</Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" size="sm" className="mt-3" onClick={() => setDelOpen(true)}>Delete account…</Button>
        )}
      </div>
    </Card>
  );
}

function Row({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-6 py-4">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

export default function SettingsPage() {
  const { data: session } = useSession();
  const { push } = useToast();
  const { data, mutate } = useSWR(keys.settings);
  const [form, setForm] = useState<Form | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data) setForm(normalize(data.settings));
  }, [data]);

  if (!data || !form) {
    return (
      <Page size="md">
        <Skeleton className="mb-8 h-8 w-40" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="mt-4 h-48 w-full rounded-xl" />
      </Page>
    );
  }

  const saved = normalize(data.settings);
  const dirty = JSON.stringify(form) !== JSON.stringify(saved);
  const user = session?.user as any;

  async function save() {
    if (!form) return;
    setSaving(true);
    try {
      await api("/api/settings", { method: "PATCH", body: form });
      await mutate();
      push("Settings saved.", "success");
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save your settings.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Page size="md">
      <PageHeader title="Settings" description="Manage your account, notifications and privacy." />

      <Card>
        <h2 className="text-sm font-medium text-ink">Account</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-ink-faint">Name</dt>
            <dd className="mt-0.5 text-ink">{user?.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-ink-faint">Username</dt>
            <dd className="mt-0.5 text-ink">@{user?.username}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs text-ink-faint">Email</dt>
            <dd className="mt-0.5 text-ink">{user?.email}</dd>
          </div>
        </dl>
        <Link href="/profile/me" className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-4" })}>
          Edit profile
        </Link>
      </Card>

      <Card className="mt-4">
        <h2 className="text-sm font-medium text-ink">Appearance</h2>
        <p className="mb-4 mt-1 text-[13px] text-ink-muted">Choose a theme, or follow your device. Press Ctrl K and search &ldquo;theme&rdquo; to switch quickly.</p>
        <ThemeSelector />
      </Card>

      <Card className="mt-4 divide-y divide-line py-1">
        <h2 className="pb-3 pt-4 text-sm font-medium text-ink">Notifications</h2>
        <Row title="In-app notifications" description="Requests, team activity and messages in your notification bell.">
          <Toggle
            checked={form.pushNotifications}
            onChange={(value) => setForm({ ...form, pushNotifications: value })}
            label="In-app notifications"
          />
        </Row>
        <Row title="Email digests" description="A summary of activity sent to your inbox.">
          <Badge>Coming soon</Badge>
        </Row>
      </Card>

      <Card className="mt-4 divide-y divide-line py-1">
        <h2 className="pb-3 pt-4 text-sm font-medium text-ink">Privacy</h2>
        <Row
          title="Profile visibility"
          description="Private profiles are hidden from Discover. Connections only lets just your connections open your profile."
        >
          <div className="w-36">
            <Select
              value={form.profileVisibility}
              onChange={(e) => setForm({ ...form, profileVisibility: e.target.value as Form["profileVisibility"] })}
              aria-label="Profile visibility"
            >
              <option value="public">Public</option>
              <option value="connections">Connections only</option>
              <option value="private">Private</option>
            </Select>
          </div>
        </Row>
      </Card>

      <SecurityCard />

      <Card className="mt-4">
        <h2 className="text-sm font-medium text-ink">Your data</h2>
        <p className="mb-4 mt-1 text-[13px] text-ink-muted">Download a copy of your profile, skills, teams and event activity as a JSON file.</p>
        <a href="/api/account/export" download className={buttonStyles({ variant: "secondary", size: "sm" })}>
          Download my data
        </a>
      </Card>

      {dirty && (
        <div className="sticky bottom-20 z-10 mt-6 flex items-center justify-between gap-3 rounded-xl border border-line-strong bg-raised px-4 py-3 shadow-pop md:bottom-6">
          <p className="text-sm text-ink-muted">You have unsaved changes.</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" disabled={saving} onClick={() => setForm(saved)}>
              Discard
            </Button>
            <Button size="sm" loading={saving} onClick={save}>
              Save changes
            </Button>
          </div>
        </div>
      )}
    </Page>
  );
}