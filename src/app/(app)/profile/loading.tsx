import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading your profile">
      <div className="pt-[calc(var(--safe-top)+68px)]">
        <Skeleton className="h-10 w-36" />
      </div>
      <Skeleton className="mx-auto size-24 rounded-full" />
      <Skeleton className="h-12 w-full rounded-control" />
      <Skeleton className="h-[72px] w-full rounded-card" />
    </LoadingRegion>
  );
}
