import type { Activity } from "@/features/activity/api/activity-queries";
import { ActivityItem } from "@/features/activity/components/activity-item";
import { useActivityActions } from "@/features/activity/hooks/use-activity-actions";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";

type ActivityFeedProps = {
	items: Activity[];
	/** highlights others' activity after this time as new; nothing is highlighted when omitted */
	unreadSince?: Date | null;
};

/** Activity items with their follow-up actions (review, send for approval, view). */
export function ActivityFeed({ items, unreadSince }: ActivityFeedProps) {
	const { activeWorkspace, user } = useSession();
	const can = useCan();
	const { run, pending } = useActivityActions(activeWorkspace.id);

	function isUnread(item: Activity): boolean {
		if (unreadSince === undefined || item.actor?.id === user.id) return false;
		return unreadSince === null || item.createdAt > unreadSince;
	}

	return (
		<ul className="divide-y">
			{items.map((item) => (
				<ActivityItem
					key={item.id}
					activity={item}
					viewerId={user.id}
					canApprove={can("certificate.approve")}
					canSubmit={can("certificate.submit")}
					isUnread={isUnread(item)}
					pendingAction={pending?.id === item.id ? pending.action : undefined}
					onAction={(action, reason) => run(item.id, action, reason)}
				/>
			))}
		</ul>
	);
}
