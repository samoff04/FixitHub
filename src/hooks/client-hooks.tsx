"use client";

import useSWR from "swr";
import { useEffect } from "react";
import { useSocket } from "@/components/providers";
import { fetcher } from "@/lib/fetcher";
import { keys } from "@/lib/keys";

export { fetcher };

export function useNotifications() {
  const { data, error, isLoading, mutate } = useSWR(keys.notifications, { refreshInterval: 60000 });
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    const onNew = () => {
      mutate();
    };
    socket.on("notification:new", onNew);
    return () => {
      socket.off("notification:new", onNew);
    };
  }, [socket, mutate]);

  return {
    notifications: (data?.notifications ?? []) as any[],
    unreadCount: (data?.unreadCount ?? 0) as number,
    isLoading,
    error,
    mutate,
  };
}

export function useConversations() {
  const { data, error, isLoading, mutate } = useSWR(keys.conversations);
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    const onUpdate = () => {
      mutate();
    };
    socket.on("conversation:updated", onUpdate);
    return () => {
      socket.off("conversation:updated", onUpdate);
    };
  }, [socket, mutate]);

  return { conversations: (data?.conversations ?? []) as any[], isLoading, error, mutate };
}

export function usePresence(onUpdate: (userId: string, isOnline: boolean) => void) {
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    const handler = ({ userId, isOnline }: { userId: string; isOnline: boolean }) => onUpdate(userId, isOnline);
    socket.on("presence:update", handler);
    return () => {
      socket.off("presence:update", handler);
    };
  }, [socket, onUpdate]);
}