import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { activityListQueryOptions } from "@/features/activity/api/activity-queries";
import { ActivityEmptyState } from "@/features/activity/components/activity-empty-state";
import { ActivityFeed } from "@/features/activity/components/activity-feed";
import { ActivityFeedSkeleton } from "@/features/activity/components/activity-feed-skeleton";
import { useSession } from "@/hooks/use-session";

/** the dashboard shows the newest few; the Activity page has the rest */
const RECENT_PAGE = { limit: 5, offset: 0 };

/** The dashboard's Recent Activity: the newest 5 items and a link to all of them. */
export function RecentActivity() {
	const { activeWorkspace } = useSession();
	const activity = useQuery(activityListQueryOptions(activeWorkspace.id, RECENT_PAGE));

	let content: ReactNode;
	if (activity.isPending) {
		content = <ActivityFeedSkeleton rows={RECENT_PAGE.limit} />;
	} else if (activity.isError) {
		content = (
			<div role="alert" className="flex min-h-32 items-center justify-center gap-3 text-sm text-muted-foreground">
				Couldn't load recent activity.
				<Button variant="outline" size="sm" onClick={() => void activity.refetch()}>
					Try again
				</Button>
			</div>
		);
	} else if (activity.data.data.length === 0) {
		content = <ActivityEmptyState />;
	} else {
		content = <ActivityFeed items={activity.data.data} />;
	}

	const total = activity.data?.pagination.total ?? 0;
	return (
		<section className="flex flex-col gap-3" aria-labelledby="recent-activity-heading">
			<div className="flex items-center justify-between gap-2">
				<h2 id="recent-activity-heading" className="text-lg font-semibold">
					Recent Activity
				</h2>
				{total > 0 && (
					<Button variant="link" className="h-auto px-0" nativeButton={false} render={<Link to="/activity" />}>
						View all{total > RECENT_PAGE.limit ? ` (${total})` : ""} <ArrowRightIcon />
					</Button>
				)}
			</div>
			<Card className="overflow-hidden py-0" aria-busy={activity.isPending}>{content}</Card>
		</section>
	);
}
