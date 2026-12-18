"use client";

import { forwardRef, useEffect, useRef, useState } from "react";
import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { Check, ChevronDown, Eye, EyeOff, Loader2, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { buttonStyles } from "@/lib/button-styles";
import type { ButtonSize, ButtonVariant } from "@/lib/button-styles";
import { cn, initials } from "@/lib/utils";
import { eventTone, roleLabel, roleTone } from "@/lib/constants";


export function Card({
  className,
  interactive,
  ...props
}: HTMLAttributes<HTMLDivElement> & { interactive?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-surface p-5",
        interactive && "transition-colors hover:border-line-strong",
        className
      )}
      {...props}
    />
  );
}

export function RowList({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface", className)} {...props} />;
}

export function EventTypeTag({ type, className }: { type: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded px-1.5 text-[11px] font-semibold", eventTone(type), className)}>{type}</span>
  );
}

export function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-faint">{title}</p>
      <div className="space-y-px">{children}</div>
    </div>
  );
}

export function FilterRow({ active, dot, onClick, children }: { active: boolean; dot?: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] transition-colors",
        active ? "bg-brand-soft font-medium text-brand-text" : "text-ink-muted hover:bg-raised hover:text-ink"
      )}
    >
      {dot ? (
        <span className={cn("h-2 w-2 rounded-full", dot)} />
      ) : (
        <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded border", active ? "border-brand bg-brand text-white" : "border-line-strong")}>
          {active && <Check size={10} strokeWidth={3} />}
        </span>
      )}
      {children}
    </button>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn("text-[11px] font-medium uppercase tracking-[0.14em] text-ink-faint", className)}>{children}</p>
  );
}

export function SectionTitle({
  title,
  action,
  count,
}: {
  title: string;
  action?: ReactNode;
  count?: number;
}) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-[15px] font-semibold tracking-tight text-ink">
        {title}
        {typeof count === "number" && (
          <span className="rounded-full bg-ink/[0.07] px-2 py-0.5 font-sans text-xs font-medium text-ink-muted">{count}</span>
        )}
      </h2>
      {action}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <Eyebrow className="mb-2">{eyebrow}</Eyebrow>}
        <h1 className="font-display text-[1.65rem] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[1.9rem]">{title}</h1>
        {description && <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}


type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = "primary", size = "md", loading, children, disabled, type = "button", ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {loading && <Loader2 size={14} className="animate-spin" />}
      {children}
    </button>
  );
});


const fieldBase =
  "w-full rounded-xl bg-raised px-3.5 text-sm text-ink ring-1 ring-inset ring-ink/[0.08] placeholder:text-ink-faint transition-all hover:ring-ink/[0.14] focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/70 disabled:cursor-not-allowed disabled:opacity-60";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref
) {
  return <input ref={ref} className={cn(fieldBase, "h-11", className)} {...props} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(fieldBase, "min-h-[88px] py-2.5", className)} {...props} />;
  }
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(function Select(
  { className, children, ...props },
  ref
) {
  return (
    <div className="relative">
      <select ref={ref} className={cn(fieldBase, "h-11 appearance-none pr-9", className)} {...props}>
        {children}
      </select>
      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint" />
    </div>
  );
});

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
  { className, onKeyUp, onBlur, ...props },
  ref
) {
  const [visible, setVisible] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  return (
    <div>
      <div className="relative">
        <input
          ref={ref}
          type={visible ? "text" : "password"}
          className={cn(fieldBase, "h-11 pr-11", className)}
          onKeyUp={(e) => {
            setCapsLock(e.getModifierState("CapsLock"));
            onKeyUp?.(e);
          }}
          onBlur={(e) => {
            setCapsLock(false);
            onBlur?.(e);
          }}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute right-1 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-ink-faint transition-colors hover:text-ink"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {capsLock && <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-300">Caps Lock is on.</p>}
    </div>
  );
});

export function SearchInput({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className={cn("relative", className)}>
      <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
      <input type="text" className={cn(fieldBase, "h-11 pl-10")} {...props} />
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-300">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-ink-faint">{hint}</p>
      ) : null}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-300 disabled:cursor-not-allowed disabled:opacity-50",
        checked ? "bg-brand" : "bg-line-strong"
      )}
    >
      <span
        className={cn(
          "block h-[18px] w-[18px] rounded-full bg-white shadow transition-transform duration-300 ease-out",
          checked ? "translate-x-[23px]" : "translate-x-[3px]"
        )}
      />
    </button>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  useEffect(() => {
    const el = refs.current[value];
    if (el) setPill({ left: el.offsetLeft, width: el.offsetWidth });
  }, [value, options.length]);

  return (
    <div role="tablist" className={cn("relative inline-flex rounded-xl bg-surface p-1 ring-1 ring-inset ring-ink/[0.08]", className)}>
      {pill && (
        <span
          aria-hidden="true"
          className="absolute bottom-1 top-1 rounded-lg bg-raised shadow ring-1 ring-inset ring-ink/[0.09] transition-all duration-300 ease-out"
          style={{ left: pill.left, width: pill.width }}
        />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          ref={(el) => {
            refs.current[option.value] = el;
          }}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "relative z-10 h-7 rounded-lg px-3.5 text-[13px] font-medium transition-colors",
            value === option.value ? "text-ink" : "text-ink-muted hover:text-ink"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}


type BadgeTone = "neutral" | "brand" | "success" | "warning" | "danger";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-ink/[0.05] text-ink-muted ring-ink/[0.08]",
  brand: "bg-brand-soft text-brand-text ring-brand/25",
  success: "bg-signal-soft text-emerald-700 dark:text-emerald-300 ring-emerald-500/25",
  warning: "bg-amber-500/10 text-amber-700 dark:text-amber-300 ring-amber-500/30",
  danger: "bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-rose-500/25",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        badgeTones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function RoleChip({ role, className }: { role: string; className?: string }) {
  const tone = roleTone(role);
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold", tone.chip, className)}>
      {roleLabel(role)}
    </span>
  );
}

export function Chip({
  active,
  onClick,
  children,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 ring-inset transition-all duration-200",
        active
          ? "bg-brand-soft text-brand-text ring-brand/50"
          : "text-ink-muted ring-ink/[0.09] hover:text-ink hover:ring-ink/[0.16]",
        className
      )}
    >
      {children}
    </button>
  );
}

const avatarPalette = [
  "bg-[#E8F0FF] text-[#1D4ED8] dark:bg-[#2563EB]/25 dark:text-[#A8C3FF]",
  "bg-[#E3F6EC] text-[#047857] dark:bg-[#10B981]/25 dark:text-[#86EFC0]",
  "bg-[#FFF1D6] text-[#B45309] dark:bg-[#F59E0B]/25 dark:text-[#FCD34D]",
  "bg-[#FDE8F1] text-[#BE185D] dark:bg-[#EC4899]/25 dark:text-[#F9A8D4]",
  "bg-[#EFE8FF] text-[#6D28D9] dark:bg-[#8B5CF6]/25 dark:text-[#C4B0FF]",
  "bg-[#E0F4F8] text-[#0E7490] dark:bg-[#06B6D4]/25 dark:text-[#7DD3E8]",
];

function hashName(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return hash;
}

export function Avatar({
  name,
  src,
  size = 40,
  online,
}: {
  name: string;
  src?: string | null;
  size?: number;
  online?: boolean;
}) {
  const tone = avatarPalette[hashName(name) % avatarPalette.length];
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);
  const dot = Math.max(8, Math.round(size * 0.26));

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      {src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={name} loading="lazy" onError={() => setBroken(true)} className="h-full w-full rounded-full object-cover" />
      ) : (
        <div
          aria-hidden="true"
          className={cn("flex h-full w-full items-center justify-center rounded-full font-semibold", tone)}
          style={{ fontSize: Math.max(10, Math.round(size * 0.38)) }}
        >
          {initials(name)}
        </div>
      )}
      {online !== undefined && (
        <span
          title={online ? "Online" : "Offline"}
          className={cn("absolute bottom-0 right-0 rounded-full ring-2 ring-surface", online ? "bg-signal" : "bg-ink-faint")}
          style={{ width: dot, height: dot }}
        />
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-xl", className)} />;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink/[0.10] px-6 py-16 text-center",
        className
      )}
    >
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-raised text-ink-muted shadow-card ring-1 ring-ink/[0.08]">
        <Icon size={20} />
      </div>
      <p className="font-display text-base font-semibold tracking-tight text-ink">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-muted">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-rose-500/25 bg-rose-500/5 px-6 py-8 text-center">
      <p className="text-sm text-rose-700 dark:text-rose-300">{message ?? "We couldn't load this. Check your connection and try again."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}