import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ListPagination } from "@/components/shared/list-pagination";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
	activityListQueryOptions,
	unreadActivityQueryOptions,
	useMarkActivitySeen,
} from "@/features/activity/api/activity-queries";
import { ActivityPageEmptyState } from "@/features/activity/components/activity-empty-state";
import { ActivityFeed } from "@/features/activity/components/activity-feed";
import { ActivityFeedSkeleton } from "@/features/activity/components/activity-feed-skeleton";
import { useSession } from "@/hooks/use-session";
import type { PageSize } from "@/lib/pagination";

/** the API pages through the newest ~1,100 items */
const MAX_PAGEABLE = 1100;
/** enough to fill the screen while a bigger page loads */
const MAX_SKELETON_ROWS = 10;

type ActivityListProps = {
	page: number;
	pageSize: PageSize;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: PageSize) => void;
};

/**
 * The notification centre: all activity, paged, with what's new since the last visit highlighted.
 * Opening it (and new activity arriving while it's open) marks everything as seen.
 */
export function ActivityList({ page, pageSize, onPageChange, onPageSizeChange }: ActivityListProps) {
	const { activeWorkspace } = useSession();
	const activity = useQuery(
		activityListQueryOptions(activeWorkspace.id, { limit: pageSize, offset: (page - 1) * pageSize }),
	);
	const unread = useQuery(unreadActivityQueryOptions(activeWorkspace.id));
	const { mutate: markSeen } = useMarkActivitySeen(activeWorkspace.id);

	// what was new when the page opened stays highlighted while the visit lasts
	const [unreadSince, setUnreadSince] = useState<Date | null | undefined>(undefined);
	if (unreadSince === undefined && unread.data) setUnreadSince(unread.data.seenAt);

	// sync with the server: the user has now seen everything (again when more arrives while open)
	const hasLoadedUnread = unread.data !== undefined;
	const unreadCount = unread.data?.count ?? 0;
	useEffect(() => {
		if (hasLoadedUnread && (unreadCount > 0 || unreadSince === null)) markSeen();
	}, [hasLoadedUnread, unreadCount, unreadSince, markSeen]);

	if (activity.isPending) {
		return (
			<div className="flex flex-col gap-4 p-6" aria-busy>
				{/* as tall as the count and page controls */}
				<div className="flex h-9 items-center justify-between gap-2">
					<Skeleton className="h-4 w-16" />
					<Skeleton className="h-9 w-64 max-w-[70%]" />
				</div>
				<Card className="overflow-hidden py-0">
					<ActivityFeedSkeleton rows={Math.min(pageSize, MAX_SKELETON_ROWS)} />
				</Card>
			</div>
		);
	}
	if (activity.isError) {
		return (
			<div role="alert" className="flex flex-col items-center gap-3 p-24 text-center text-sm text-muted-foreground">
				Couldn't load the activity.
				<Button variant="outline" size="sm" onClick={() => void activity.refetch()}>
					Try again
				</Button>
			</div>
		);
	}
	const { data, pagination } = activity.data;

	if (pagination.total === 0) return <ActivityPageEmptyState />;

	return (
		<div className="flex flex-col gap-4 p-6">
			<div className="flex flex-wrap items-center gap-2">
				<span className="text-sm">
					<strong>{pagination.total}</strong> {pagination.total === 1 ? "item" : "items"}
					{unreadCount > 0 && unreadSince !== undefined && (
						<span className="text-muted-foreground"> · new ones are highlighted</span>
					)}
				</span>
				{pagination.total > 0 && (
					<div className="ml-auto flex items-center gap-2">
						<ListPagination
							page={page}
							pageSize={pageSize}
							total={Math.min(pagination.total, MAX_PAGEABLE)}
							onPageChange={onPageChange}
							onPageSizeChange={onPageSizeChange}
						/>
					</div>
				)}
			</div>
			<Card className="overflow-hidden py-0">
				{data.length === 0 ? (
					<p className="p-10 text-center text-sm text-muted-foreground">
						Nothing on this page.{" "}
						<button type="button" className="text-primary hover:underline" onClick={() => onPageChange(1)}>
							Go to the first page
						</button>
					</p>
				) : (
					<ActivityFeed items={data} unreadSince={unreadSince} />
				)}
			</Card>
		</div>
	);
}
