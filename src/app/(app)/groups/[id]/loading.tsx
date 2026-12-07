import { LoadingRegion, Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <LoadingRegion label="Loading group">
      <div className="flex flex-col gap-3 pt-[calc(var(--safe-top)+12px)]">
        <Skeleton className="h-11 w-24" />
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-10 w-56" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-40 rounded-full" />
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
      </div>
      <Skeleton className="mx-auto aspect-[3/2] w-full max-w-[300px] rounded-card" />
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-[180px] w-full rounded-card" />
      </div>
    </LoadingRegion>
  );
}
