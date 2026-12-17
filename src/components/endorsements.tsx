"use client";

import { useState } from "react";
import useSWR from "swr";
import { Award, Check } from "lucide-react";
import { Button, Card, Chip } from "./ui";
import { useToast } from "./providers";
import { api } from "@/lib/api";
import { ENDORSEMENT_TRAITS, traitLabel } from "@/lib/chemistry";

export function Endorsements({ userId, isSelf }: { userId: string; isSelf: boolean }) {
  const { data } = useSWR<{ traits: { trait: string; count: number }[]; endorsers: number; teams: number }>(`/api/profile/${userId}/endorsements`);
  if (!data) return null;

  const total = data.traits.length;

  return (
    <Card className="mt-4">
      <div className="flex items-center gap-2">
        <Award size={15} className="text-brand-text" />
        <h2 className="text-sm font-medium text-ink">Collaboration reputation</h2>
      </div>
      {total === 0 ? (
        <p className="mt-3 text-sm text-ink-faint">
          {isSelf ? "Teammates can endorse you from your team page. Their endorsements appear here." : "No teammate endorsements yet."}
        </p>
      ) : (
        <>
          <ul className="mt-4 flex flex-wrap gap-2">
            {data.traits.map((t) => (
              <li key={t.trait} className="flex items-center gap-2 rounded-full bg-brand-soft py-1 pl-3 pr-1.5 text-[13px] font-medium text-brand-text">
                {traitLabel(t.trait)}
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 font-mono text-[11px] text-white">{t.count}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-faint">
            From {data.endorsers} {data.endorsers === 1 ? "teammate" : "teammates"} across {data.teams} {data.teams === 1 ? "team" : "teams"}. Only people who shared a team can endorse.
          </p>
        </>
      )}
    </Card>
  );
}

export function EndorsePanel({
  teamId,
  toId,
  name,
  current,
  onSaved,
}: {
  teamId: string;
  toId: string;
  name: string;
  current: string[];
  onSaved: () => void;
}) {
  const { push } = useToast();
  const [picked, setPicked] = useState<string[]>(current);
  const [saving, setSaving] = useState(false);

  function toggle(value: string) {
    setPicked((p) => (p.includes(value) ? p.filter((v) => v !== value) : p.length >= 3 ? p : [...p, value]));
  }

  async function save() {
    setSaving(true);
    try {
      await api(`/api/teams/${teamId}/endorsements`, { method: "POST", body: { toId, traits: picked } });
      push(picked.length ? `Endorsed ${name}.` : "Endorsement removed.", "success");
      onSaved();
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not save.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="border-t border-line bg-raised/60 px-5 py-4">
      <p className="text-[13px] font-medium text-ink">What is {name} great at? <span className="font-normal text-ink-faint">Pick up to three.</span></p>
      <div className="mt-3 flex flex-wrap gap-2">
        {ENDORSEMENT_TRAITS.map((t) => (
          <Chip key={t.value} active={picked.includes(t.value)} onClick={() => toggle(t.value)}>
            {t.label}
          </Chip>
        ))}
      </div>
      <Button size="sm" className="mt-3" loading={saving} onClick={save}>
        <Check size={13} /> Save
      </Button>
    </div>
  );
}
