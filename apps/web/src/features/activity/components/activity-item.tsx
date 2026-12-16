import { Link } from "@tanstack/react-router";
import {
	BadgeCheckIcon,
	ClockIcon,
	SendIcon,
	Trash2Icon,
	Undo2Icon,
	XCircleIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { LoadingButton } from "@/components/shared/loading-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Activity, ActivityAction } from "@/features/activity/api/activity-queries";
import { ActivityReviewSheet } from "@/features/activity/components/activity-review-sheet";
import { formatRelativeTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";

const ICONS: Record<Activity["type"], { icon: ReactNode; className: string }> = {
	issued: { icon: <SendIcon />, className: "bg-primary/30 text-primary" },
	submitted_for_approval: { icon: <ClockIcon />, className: "bg-warning/15 text-warning" },
	resubmitted: { icon: <ClockIcon />, className: "bg-warning/15 text-warning" },
	unapproved: { icon: <Undo2Icon />, className: "bg-warning/15 text-warning" },
	approved: { icon: <BadgeCheckIcon />, className: "bg-success/15 text-success" },
	rejected: { icon: <XCircleIcon />, className: "bg-destructive/10 text-destructive" },
	deleted: { icon: <Trash2Icon />, className: "bg-muted text-muted-foreground" },
};

function plural(count: number): string {
	return count === 1 ? "1 certificate" : `${count} certificates`;
}

/** what happened, after the actor's name */
function describe(activity: Activity): string {
	const n = plural(activity.count);
	switch (activity.type) {
		case "issued":
			return `issued ${n}`;
		case "submitted_for_approval":
			return `sent ${n} for approval`;
		case "approved":
			return `approved ${n}`;
		case "rejected":
			return `rejected ${n}`;
		case "resubmitted":
			return `sent ${n} back for approval`;
		case "unapproved":
			return `moved ${n} back to waiting for approval`;
		case "deleted":
			return `deleted ${n}`;
		default: {
			const unknown: never = activity.type;
			return String(unknown);
		}
	}
}

function isWaiting(type: Activity["type"]): boolean {
	return type === "submitted_for_approval" || type === "resubmitted" || type === "unapproved";
}

type ActivityItemProps = {
	activity: Activity;
	/** the signed-in user: their own actions read "You …" */
	viewerId: string;
	canApprove: boolean;
	canSubmit: boolean;
	/** new since the viewer last opened the activity */
	isUnread?: boolean;
	/** the action in flight on this item, if any */
	pendingAction: ActivityAction | undefined;
	onAction: (action: ActivityAction, reason?: string) => Promise<void>;
};

/** One line of Recent Activity, with what's left to do on it. */
export function ActivityItem({
	activity,
	viewerId,
	canApprove,
	canSubmit,
	isUnread = false,
	pendingAction,
	onAction,
}: ActivityItemProps) {
	const icon = ICONS[activity.type];
	const who = activity.actor?.id === viewerId ? "You" : (activity.actor?.name ?? "Someone");
	const isBusy = pendingAction !== undefined;

	let actions: ReactNode = null;
	if (isWaiting(activity.type) && activity.openCount > 0) {
		actions = canApprove ? (
			<ActivityReviewSheet activity={activity} who={who} pendingAction={pendingAction} onAction={onAction} />
		) : (
			<>
				<Badge variant="secondary">{activity.openCount} waiting for the owner</Badge>
				<Button
					variant="outline"
					size="sm"
					nativeButton={false}
					render={<Link to="/certificates" search={{ status: ["pending_approval"] }} />}
				>
					Review
				</Button>
			</>
		);
	} else if (activity.type === "rejected" && activity.openCount > 0 && canSubmit) {
		actions = (
			<LoadingButton
				variant="outline"
				size="sm"
				isLoading={pendingAction === "resubmit"}
				loadingText="Sending…"
				disabled={isBusy}
				onClick={() => void onAction("resubmit").catch(() => undefined)}
			>
				Send {activity.openCount} for approval
			</LoadingButton>
		);
	}

	return (
		<li className={cn("relative flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center", isUnread && "bg-primary/15")}>
			{isUnread && (
				<span className="absolute top-1/2 left-2 size-1.5 -translate-y-1/2 rounded-full bg-primary-strong">
					<span className="sr-only">New</span>
				</span>
			)}
			<div className="flex min-w-0 flex-1 items-start gap-3">
				<span
					aria-hidden
					className={cn("flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4", icon.className)}
				>
					{icon.icon}
				</span>
				<div className="flex min-w-0 flex-col gap-0.5">
					<p className="text-sm">
						<span className="font-medium">{who}</span>{" "}
						{describe(activity)}
					</p>
					<p className="truncate text-xs text-muted-foreground">
						<time dateTime={activity.createdAt.toISOString()} title={activity.createdAt.toLocaleString()}>
							{formatRelativeTime(activity.createdAt)}
						</time>
						{activity.certificateTemplateName && ` · ${activity.certificateTemplateName}`}
						{activity.reason && ` · “${activity.reason}”`}
					</p>
				</div>
			</div>
			{actions && <div className="flex shrink-0 items-center gap-2 pl-11 sm:pl-0">{actions}</div>}
		</li>
	);
}
