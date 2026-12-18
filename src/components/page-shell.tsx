import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const widths = {
  md: "max-w-3xl",
  lg: "max-w-5xl",
  xl: "max-w-6xl",
};

export function Page({
  children,
  className,
  size = "xl",
}: {
  children: ReactNode;
  className?: string;
  size?: keyof typeof widths;
}) {
  return (
    <div className="md:pl-60">
      <main id="main" className={cn("mx-auto w-full animate-fade-in px-4 pb-24 pt-6 md:px-8 md:pb-16 md:pt-10", widths[size], className)}>
        {children}
      </main>
    </div>
  );
}
