import { cn } from "./utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "accent";
export type ButtonSize = "sm" | "md" | "lg";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-brand text-white shadow-[0_10px_24px_-12px_rgb(var(--brand)/0.75)] hover:bg-brand-hover active:translate-y-px",
  accent:
    "bg-ink text-ink-on hover:bg-ink/90 active:translate-y-px",
  secondary:
    "bg-surface text-ink ring-1 ring-inset ring-line-strong hover:bg-raised active:translate-y-px",
  ghost: "text-ink-muted hover:bg-ink/[0.06] hover:text-ink",
  danger: "bg-rose-500/10 text-rose-700 dark:text-rose-300 ring-1 ring-inset ring-rose-500/25 hover:bg-rose-500/15",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-9 px-4 text-sm",
  lg: "h-11 px-6 text-[15px]",
};

export function buttonStyles(options: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  const { variant = "primary", size = "md", className } = options;
  return cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-xl font-medium transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    className
  );
}
