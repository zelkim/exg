import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading your wishlist">
      <div className="flex flex-col gap-3 pt-[calc(var(--safe-top)+68px)]">
        <Skeleton className="h-10 w-44" />
        <Skeleton className="h-4 w-full" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Skeleton className="h-11 rounded-control" />
        <Skeleton className="h-11 rounded-control" />
      </div>
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-[240px] w-full rounded-card" />
      </div>
    </LoadingRegion>
  );
}
