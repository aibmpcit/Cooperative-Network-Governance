import { Skeleton, TableSkeleton } from "@/components/ui";

export default function Loading() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-9 w-64" />
      <div className="rounded-lg border border-line bg-white">
        <TableSkeleton />
      </div>
    </div>
  );
}
