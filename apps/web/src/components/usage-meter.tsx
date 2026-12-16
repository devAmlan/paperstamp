import { useQuery } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceUsageQueryOptions } from "@/lib/workspace";

type UsageMeterProps = { workspaceId: string };

/** Sidebar certificate usage against the plan limit. */
export function UsageMeter({ workspaceId }: UsageMeterProps) {
	const usage = useQuery(workspaceUsageQueryOptions(workspaceId));
	const certificates = usage.data?.certificates;
	const percentUsed =
		certificates?.limit ? Math.min(100, (certificates.used / certificates.limit) * 100) : 0;

	return (
		<div className="flex flex-col gap-2 rounded-lg bg-muted p-3 text-sm">
			<div className="flex justify-between">
				<span>Certificate Usage</span>
				{usage.isPending ? (
					<Skeleton className="h-4 w-14" />
				) : (
					<span>
						{certificates
							? `${certificates.used} / ${certificates.limit ?? "Unlimited"}`
							: "–"}
					</span>
				)}
			</div>
			<div
				role="progressbar"
				aria-label="Certificate usage"
				aria-valuemin={0}
				aria-valuemax={100}
				aria-valuenow={Math.round(percentUsed)}
				className="h-2 overflow-hidden rounded-full bg-border"
			>
				<div className="h-full rounded-full bg-primary-strong" style={{ width: `${percentUsed}%` }} />
			</div>
		</div>
	);
}
