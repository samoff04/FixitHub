import { Page } from "./page-shell";
import { Skeleton } from "./ui";

type Variant = "grid" | "list" | "detail" | "dashboard";

function HeaderSkeleton() {
  return (
    <div className="mb-8 space-y-2">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
    </div>
  );
}

export function PageSkeleton({ variant = "grid" }: { variant?: Variant }) {
  if (variant === "detail") {
    return (
      <Page size="md">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="mt-4 h-28 w-full rounded-xl" />
        <Skeleton className="mt-4 h-28 w-full rounded-xl" />
      </Page>
    );
  }

  if (variant === "list") {
    return (
      <Page size="md">
        <HeaderSkeleton />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      </Page>
    );
  }

  if (variant === "dashboard") {
    return (
      <Page>
        <HeaderSkeleton />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <HeaderSkeleton />
      <Skeleton className="mb-6 h-10 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-48 rounded-xl" />
        ))}
      </div>
    </Page>
  );
}