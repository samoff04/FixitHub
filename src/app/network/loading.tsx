import { Page } from "@/components/page-shell";
import { Skeleton } from "@/components/ui";

export default function Loading() {
  return (
    <Page size="lg">
      <Skeleton className="mb-8 h-10 w-56" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </Page>
  );
}
