"use client";

import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ArrowUp } from "lucide-react";
import { useSocket, useToast } from "./providers";
import { Avatar, Skeleton } from "./ui";
import { api } from "@/lib/api";
import { cn, formatTime } from "@/lib/utils";

type Msg = {
  id: string;
  conversationId: string;
  content: string;
  senderId: string;
  createdAt: string;
  sender: { name: string; avatarUrl: string | null };
};

function mergeMessage(list: Msg[], msg: Msg) {
  return list.some((m) => m.id === msg.id) ? list : [...list, msg];
}

export function ChatWindow({
  conversationId,
  isGroup,
  onRead,
}: {
  conversationId: string;
  isGroup: boolean;
  onRead?: () => void;
}) {
  const { data: session } = useSession();
  const { socket } = useSocket();
  const { push } = useToast();
  const meId = (session?.user as any)?.id as string | undefined;

  const [messages, setMessages] = useState<Msg[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);

  const scrollerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickRef = useRef(true);
  const prependHeightRef = useRef<number | null>(null);
  const emittedTypingRef = useRef(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onReadRef = useRef(onRead);
  onReadRef.current = onRead;

  // Load the latest page of messages whenever the conversation changes.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMessages([]);
    setNextCursor(null);
    setTyping(false);
    stickRef.current = true;

    api(`/api/conversations/${conversationId}/messages`)
      .then((data) => {
        if (cancelled) return;
        setMessages(data.messages ?? []);
        setNextCursor(data.nextCursor ?? null);
        onReadRef.current?.();
      })
      .catch((e) => {
        if (!cancelled) push(e instanceof Error ? e.message : "Could not load messages.", "error");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [conversationId, push]);

  // Realtime: join the room (and re-join after a reconnect), listen for messages and typing.
  useEffect(() => {
    if (!socket) return;

    const join = () => socket.emit("conversation:join", conversationId);
    join();
    socket.on("connect", join);

    const onMessage = (msg: Msg) => {
      if (msg.conversationId !== conversationId) return;
      setMessages((prev) => mergeMessage(prev, msg));
      if (msg.senderId !== meId) setTyping(false);
    };

    const onTyping = (payload: { userId: string; conversationId: string; isTyping: boolean }) => {
      if (payload.conversationId !== conversationId || payload.userId === meId) return;
      setTyping(payload.isTyping);
      if (remoteTypingTimerRef.current) clearTimeout(remoteTypingTimerRef.current);
      if (payload.isTyping) {
        remoteTypingTimerRef.current = setTimeout(() => setTyping(false), 4000);
      }
    };

    socket.on("message:new", onMessage);
    socket.on("typing:update", onTyping);

    return () => {
      socket.emit("conversation:leave", conversationId);
      socket.off("connect", join);
      socket.off("message:new", onMessage);
      socket.off("typing:update", onTyping);
    };
  }, [socket, conversationId, meId]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (remoteTypingTimerRef.current) clearTimeout(remoteTypingTimerRef.current);
    };
  }, []);

  // Keep the view pinned to the bottom unless the reader scrolled up, and keep
  // position steady when older messages are prepended.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    if (prependHeightRef.current !== null) {
      el.scrollTop = el.scrollHeight - prependHeightRef.current;
      prependHeightRef.current = null;
      return;
    }
    if (stickRef.current) el.scrollTop = el.scrollHeight;
  }, [messages, typing, loading]);

  function onScroll() {
    const el = scrollerRef.current;
    if (!el) return;
    stickRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  async function loadEarlier() {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const data = await api(`/api/conversations/${conversationId}/messages?cursor=${nextCursor}`);
      prependHeightRef.current = scrollerRef.current?.scrollHeight ?? null;
      setMessages((prev) => [...(data.messages as Msg[]).filter((m) => !prev.some((p) => p.id === m.id)), ...prev]);
      setNextCursor(data.nextCursor ?? null);
    } catch (e) {
      push(e instanceof Error ? e.message : "Could not load earlier messages.", "error");
    } finally {
      setLoadingMore(false);
    }
  }

  function stopTyping() {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (emittedTypingRef.current) {
      socket?.emit("typing:stop", { conversationId });
      emittedTypingRef.current = false;
    }
  }

  function handleChange(value: string) {
    setText(value);

    const el = inputRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
    }

    if (!socket) return;
    if (!emittedTypingRef.current) {
      socket.emit("typing:start", { conversationId });
      emittedTypingRef.current = true;
    }
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(stopTyping, 1500);
  }

  async function send() {
    const content = text.trim();
    if (!content || sending) return;
    setSending(true);
    setText("");
    stickRef.current = true;
    if (inputRef.current) inputRef.current.style.height = "auto";
    stopTyping();

    try {
      const data = await api(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        body: { content },
      });
      setMessages((prev) => mergeMessage(prev, data.message));
    } catch (e) {
      setText(content);
      push(e instanceof Error ? e.message : "Message not sent.", "error");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scrollerRef} onScroll={onScroll} className="flex-1 overflow-y-auto px-4 py-4">
        {loading ? (
          <div className="mx-auto max-w-2xl space-y-3">
            <Skeleton className="h-10 w-1/2" />
            <Skeleton className="ml-auto h-10 w-2/5" />
            <Skeleton className="h-10 w-3/5" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-ink-faint">No messages yet. Say hello.</p>
          </div>
        ) : (
          <div className="mx-auto flex max-w-2xl flex-col">
            {nextCursor && (
              <div className="mb-4 flex justify-center">
                <button
                  type="button"
                  onClick={loadEarlier}
                  disabled={loadingMore}
                  className="rounded-full border border-line px-3 py-1 text-xs text-ink-muted transition-colors hover:border-line-strong hover:text-ink disabled:opacity-60"
                >
                  {loadingMore ? "Loading…" : "Load earlier messages"}
                </button>
              </div>
            )}

            {messages.map((m, i) => {
              const prev = messages[i - 1];
              const mine = m.senderId === meId;
              const grouped =
                !!prev &&
                prev.senderId === m.senderId &&
                new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60 * 1000;

              return (
                <div
                  key={m.id}
                  className={cn("flex items-end gap-2", mine ? "justify-end" : "justify-start", grouped ? "mt-0.5" : "mt-3")}
                >
                  {!mine &&
                    (grouped ? (
                      <div className="w-7 shrink-0" />
                    ) : (
                      <Avatar name={m.sender.name} src={m.sender.avatarUrl} size={28} />
                    ))}
                  <div
                    className={cn(
                      "max-w-[78%] rounded-2xl px-3.5 py-2 text-sm",
                      mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md border border-line bg-raised text-ink"
                    )}
                  >
                    {!mine && isGroup && !grouped && (
                      <p className="mb-0.5 text-xs font-medium text-brand-text">{m.sender.name}</p>
                    )}
                    <p className="whitespace-pre-wrap break-words">{m.content}</p>
                    <span className={cn("mt-1 block text-right text-[10px]", mine ? "text-white/70" : "text-ink-faint")}>
                      {formatTime(m.createdAt)}
                    </span>
                  </div>
                </div>
              );
            })}

            {typing && <p className="mt-2 pl-9 text-xs text-ink-faint">typing…</p>}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="border-t border-line p-3"
      >
        <div className="mx-auto flex max-w-2xl items-end gap-2">
          <textarea
            ref={inputRef}
            rows={1}
            value={text}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            placeholder="Write a message"
            aria-label="Message"
            className="max-h-[120px] min-h-10 flex-1 resize-none rounded-lg border border-line bg-raised px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint transition-colors hover:border-line-strong focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
          />
          <button
            type="submit"
            disabled={!text.trim() || sending}
            aria-label="Send message"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowUp size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}