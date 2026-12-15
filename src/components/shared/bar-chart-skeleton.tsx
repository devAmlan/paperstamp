import { Skeleton } from "@/components/ui/skeleton";

const GRID_LINES = 5;

type BarChartSkeletonProps = {
	/** bar heights (%), grouped per x-axis step */
	groups: readonly (readonly number[])[];
	/** how many x-axis labels */
	labels: number;
	/** how many legend entries */
	legend?: number;
};

/** An `h-72` bar chart while its data loads: y axis, grid, bars, x axis and legend in place. */
export function BarChartSkeleton({ groups, labels, legend = 0 }: BarChartSkeletonProps) {
	return (
		<div className="flex h-72 flex-col pt-1 pr-2">
			<div className="flex min-h-0 flex-1">
				<div className="flex w-8 shrink-0 flex-col items-end justify-between pr-2">
					{Array.from({ length: GRID_LINES }, (_, i) => (
						<Skeleton key={i} className="h-2.5 w-4" />
					))}
				</div>
				<div className="relative flex min-w-0 flex-1 items-end">
					<div className="absolute inset-0 flex flex-col justify-between">
						{Array.from({ length: GRID_LINES }, (_, i) => (
							<div key={i} className="border-t border-border/50" />
						))}
					</div>
					{groups.map((bars, group) => (
						<div key={group} className="flex h-full min-w-0 flex-1 justify-center">
							<div className="flex h-full w-4/5 items-end justify-center gap-1">
								{bars.map((height, bar) => (
									<Skeleton
										key={bar}
										className="max-w-7 min-w-0 flex-1 rounded-t-sm rounded-b-none"
										style={{ height: `${height}%` }}
									/>
								))}
							</div>
						</div>
					))}
				</div>
			</div>
			<div className="flex h-7.5 shrink-0 items-center pl-8">
				{Array.from({ length: labels }, (_, i) => (
					<div key={i} className="flex min-w-0 flex-1 justify-center">
						<Skeleton className="h-2.5 w-1/2 max-w-8" />
					</div>
				))}
			</div>
			{legend > 0 && (
				<div className="flex h-7 shrink-0 items-end justify-center gap-4">
					{Array.from({ length: legend }, (_, i) => (
						<Skeleton key={i} className="h-3 w-16" />
					))}
				</div>
			)}
		</div>
	);
}
