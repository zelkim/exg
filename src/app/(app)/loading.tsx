import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading your groups">
      <div className="flex flex-col gap-3 pt-[calc(var(--safe-top)+68px)]">
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="flex flex-col gap-3">
        <Skeleton className="h-4 w-28" />
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-[92px] w-full rounded-card" />
        ))}
      </div>
    </LoadingRegion>
  );
}
