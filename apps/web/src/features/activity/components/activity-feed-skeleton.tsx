import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** text widths, repeated down the list so the rows don't look identical */
const WIDTHS = [
	["w-56", "w-36"],
	["w-44", "w-48"],
	["w-64", "w-28"],
	["w-48", "w-40"],
] as const;

/** Placeholder rows with the same layout and height as `ActivityItem`. */
export function ActivityFeedSkeleton({ rows }: { rows: number }) {
	return (
		<div className="divide-y" aria-hidden>
			{Array.from({ length: rows }, (_, i) => {
				const [title, details] = WIDTHS[i % WIDTHS.length];
				return (
					<div key={i} className="flex items-start gap-3 px-6 py-4">
						<Skeleton className="size-8 shrink-0 rounded-full" />
						<div className="flex min-w-0 flex-1 flex-col gap-0.5">
							<Skeleton className={cn("my-0.5 h-4 max-w-full", title)} />
							<Skeleton className={cn("my-0.5 h-3 max-w-full", details)} />
						</div>
					</div>
				);
			})}
		</div>
	);
}
