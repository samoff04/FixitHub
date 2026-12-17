"use client";

import { useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, MessageSquare } from "lucide-react";
import { ChatWindow } from "@/components/chat-window";
import { Avatar, EmptyState, Skeleton } from "@/components/ui";
import { useConversations } from "@/hooks/client-hooks";
import { buttonStyles } from "@/lib/button-styles";
import { cn, timeAgo } from "@/lib/utils";

function useConversationInfo(c: any, meId?: string) {
  const isGroup = !!c?.isGroup;
  const teamId: string | null = c?.team?.id ?? null;
  const other = !isGroup ? c?.participants?.find((p: any) => p.user.id !== meId)?.user ?? null : null;
  const title: string = isGroup ? c?.team?.name ?? "Group chat" : other?.name ?? "Unknown user";
  return { isGroup, teamId, other, title };
}

function ConversationRow({
  conversation,
  meId,
  active,
  onSelect,
}: {
  conversation: any;
  meId?: string;
  active: boolean;
  onSelect: () => void;
}) {
  const info = useConversationInfo(conversation, meId);
  const last = conversation.lastMessage;
  const unread = !active && conversation.unreadCount > 0;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 border-b border-ink/[0.04] px-4 py-3 text-left transition-colors hover:bg-ink/[0.03]",
        active && "bg-ink/[0.05] shadow-[inset_2px_0_0_rgb(var(--brand))]"
      )}
    >
      <Avatar name={info.title} src={info.other?.avatarUrl} online={info.other ? info.other.isOnline : undefined} size={38} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <p className={cn("truncate text-sm text-ink", unread ? "font-semibold" : "font-medium")}>{info.title}</p>
          {last && <span className="shrink-0 text-[11px] text-ink-faint">{timeAgo(last.createdAt)}</span>}
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[13px] text-ink-muted">
            {last ? `${last.senderId === meId ? "You: " : ""}${last.content}` : "No messages yet"}
          </p>
          {unread && (
            <span className="flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-semibold text-white">
              {conversation.unreadCount > 9 ? "9+" : conversation.unreadCount}
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

function ChatHeader({ conversation, meId, onBack }: { conversation: any; meId?: string; onBack: () => void }) {
  const info = useConversationInfo(conversation, meId);
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Back to conversations"
        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-raised md:hidden"
      >
        <ArrowLeft size={18} />
      </button>
      <Avatar name={info.title} src={info.other?.avatarUrl} online={info.other ? info.other.isOnline : undefined} size={34} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">{info.title}</p>
        <p className="text-xs text-ink-faint">
          {info.isGroup
            ? `${conversation.participants.length} members`
            : info.other?.isOnline
              ? "Online"
              : "Offline"}
        </p>
      </div>
      {info.teamId && (
        <Link href={`/teams/${info.teamId}`} className={buttonStyles({ variant: "ghost", size: "sm" })}>
          View team
        </Link>
      )}
    </div>
  );
}

export default function MessagesPage() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const meId = (session?.user as any)?.id as string | undefined;
  const { conversations, isLoading, mutate } = useConversations();
  const [activeId, setActiveId] = useState<string | null>(searchParams.get("c"));

  const active = conversations.find((c: any) => c.id === activeId) ?? null;

  return (
    <main className="mx-auto w-full max-w-6xl animate-fade-in px-4 pb-24 pt-20 md:pb-6 md:pt-24">
      <div className="grid h-[calc(100dvh-11rem)] overflow-hidden rounded-2xl bg-surface shadow-card ring-1 ring-ink/[0.07] md:h-[calc(100dvh-7.5rem)] md:grid-cols-[320px_1fr]">
        <section
          aria-label="Conversations"
          className={cn("min-h-0 flex-col border-line md:flex md:border-r", activeId ? "hidden" : "flex")}
        >
          <div className="border-b border-ink/[0.07] px-4 py-3.5">
            <h1 className="font-display text-base font-semibold tracking-tight text-ink">Messages</h1>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {isLoading && conversations.length === 0 ? (
              <div className="space-y-2 p-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-4">
                <EmptyState
                  icon={MessageSquare}
                  title="No conversations"
                  description="Connect with someone from Discover, then message them here."
                />
              </div>
            ) : (
              conversations.map((c: any) => (
                <ConversationRow
                  key={c.id}
                  conversation={c}
                  meId={meId}
                  active={c.id === activeId}
                  onSelect={() => setActiveId(c.id)}
                />
              ))
            )}
          </div>
        </section>

        <section aria-label="Chat" className={cn("min-h-0 flex-col md:flex", activeId ? "flex" : "hidden")}>
          {active ? (
            <>
              <ChatHeader conversation={active} meId={meId} onBack={() => setActiveId(null)} />
              <div className="min-h-0 flex-1">
                <ChatWindow
                  key={active.id}
                  conversationId={active.id}
                  isGroup={!!active.isGroup}
                  onRead={() => mutate()}
                />
              </div>
            </>
          ) : activeId && isLoading ? (
            <div className="p-6">
              <Skeleton className="h-10 w-1/3" />
            </div>
          ) : (
            <div className="flex h-full items-center justify-center p-6">
              <EmptyState
                icon={MessageSquare}
                title="Select a conversation"
                description="Choose a chat from the list to start messaging."
                className="border-0"
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}