"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import type { Session } from "next-auth";
import { SWRConfig, useSWRConfig } from "swr";
import { io, Socket } from "socket.io-client";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { fetcher } from "@/lib/fetcher";

type ToastVariant = "success" | "error" | "info";
type Toast = { id: string; message: string; variant: ToastVariant };
type ToastContextType = { push: (message: string, variant?: ToastVariant) => void };

const ToastContext = createContext<ToastContextType>({ push: () => {} });
export const useToast = () => useContext(ToastContext);

const toastIcons = {
  success: <CheckCircle2 size={16} className="text-signal" />,
  error: <XCircle size={16} className="text-rose-600 dark:text-rose-300" />,
  info: <Info size={16} className="text-brand-text" />,
};

function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (message: string, variant: ToastVariant = "info") => {
      const id = Math.random().toString(36).slice(2);
      setToasts((list) => [...list.slice(-3), { id, message, variant }]);
      timers.current.set(id, setTimeout(() => dismiss(id), 4000));
    },
    [dismiss]
  );

  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 left-4 right-4 z-[100] flex flex-col items-end gap-2 md:bottom-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto relative flex w-full max-w-sm animate-slide-up items-center gap-3 overflow-hidden rounded-lg border border-line bg-raised px-3.5 py-2.5 shadow-pop"
          >
            {toastIcons[t.variant]}
            <p className="flex-1 text-sm text-ink">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              className="text-ink-faint transition-colors hover:text-ink"
            >
              <X size={14} />
            </button>
            <span
              aria-hidden="true"
              className={`absolute inset-x-0 bottom-0 h-[2px] origin-left animate-toastbar ${
                t.variant === "success" ? "bg-signal/70" : t.variant === "error" ? "bg-rose-400/70" : "bg-brand/70"
              }`}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

type SocketContextType = { socket: Socket | null; connected: boolean };
const SocketContext = createContext<SocketContextType>({ socket: null, connected: false });
export const useSocket = () => useContext(SocketContext);

function SocketProvider({ children }: { children: ReactNode }) {
  const { status } = useSession();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (status !== "authenticated") return;
    const s = io({ path: "/api/socket" });
    const refreshPeople = () => {
      mutate((key) => typeof key === "string" && /^\/api\/(profile|connections|discover|conversations)/.test(key));
    };
    s.on("connection:update", refreshPeople);
    s.on("notification:new", (n: { type?: string }) => {
      if (n?.type?.startsWith("CONNECTION")) refreshPeople();
    });
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    setSocket(s);
    return () => {
      s.disconnect();
      setSocket(null);
      setConnected(false);
    };
  }, [status, mutate]);

  const value = useMemo(() => ({ socket, connected }), [socket, connected]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function Providers({ children, session }: { children: ReactNode; session: Session | null }) {
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      <SWRConfig
        value={{
          fetcher,
          revalidateOnFocus: true,
          focusThrottleInterval: 4000,
          dedupingInterval: 2000,
          keepPreviousData: true,
          errorRetryCount: 2,
        }}
      >
        <ToastProvider>
          <SocketProvider>{children}</SocketProvider>
        </ToastProvider>
      </SWRConfig>
    </SessionProvider>
  );
}