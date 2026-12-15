import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type ResourceCardSkeletonProps = {
	/** placeholders for the card's details, between the date and the actions */
	details?: ReactNode;
};

/** A `ResourceList` card while its item loads: same frame, with the thumbnail, text and actions in place. */
export function ResourceCardSkeleton({ details }: ResourceCardSkeletonProps) {
	return (
		<Card className="relative h-full gap-5 rounded-2xl p-4 sm:flex-row">
			<div className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border sm:w-2/5">
				<Skeleton className="size-full rounded-none" />
			</div>
			<Skeleton className="absolute top-5 right-6 h-4 w-1.5 rounded-full" />
			<div className="flex min-w-0 flex-1 flex-col gap-3">
				<div className="flex flex-col gap-1.5 sm:pr-10">
					<Skeleton className="my-1 h-5 w-3/4" />
					<Skeleton className="my-0.5 h-4 w-40 max-w-full" />
				</div>
				{details && <div className="flex flex-col gap-3">{details}</div>}
				<div className="mt-auto flex flex-wrap gap-2 border-t pt-3">
					<Skeleton className="h-9 w-22 rounded-lg" />
					<Skeleton className="h-9 w-22 rounded-lg" />
				</div>
			</div>
		</Card>
	);
}
