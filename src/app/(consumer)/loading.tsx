import { OfferCardSkeleton, Skeleton } from '@/components/ui/Skeleton';

export default function ConsumerLoading() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-36 w-full rounded-3xl" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <OfferCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
