import { useQuery } from "@tanstack/react-query";
import { BadgeCheckIcon, ClockIcon, type LucideIcon, SendIcon, Trash2Icon, Undo2Icon, XCircleIcon } from "lucide-react";
import {
	type CertificateHistoryItem,
	certificateHistoryQueryOptions,
} from "@/features/certificates/api/certificate-log-queries";
import { TimelineError, TimelineItem, TimelineSkeleton } from "@/features/certificates/components/certificate-timeline";
import { useSession } from "@/hooks/use-session";

const ENTRIES: Record<CertificateHistoryItem["type"], { label: string; icon: LucideIcon }> = {
	issued: { label: "Issued", icon: SendIcon },
	submitted_for_approval: { label: "Sent for approval", icon: ClockIcon },
	approved: { label: "Approved and issued", icon: BadgeCheckIcon },
	rejected: { label: "Rejected", icon: XCircleIcon },
	resubmitted: { label: "Sent back for approval", icon: ClockIcon },
	unapproved: { label: "Moved back to waiting for approval", icon: Undo2Icon },
	deleted: { label: "Deleted", icon: Trash2Icon },
};

/** Who issued, approved, rejected or resubmitted the certificate. */
export function CertificateHistory({ certificateId }: { certificateId: string }) {
	const { activeWorkspace, user } = useSession();
	const history = useQuery(certificateHistoryQueryOptions(activeWorkspace.id, certificateId));

	if (history.isPending) return <TimelineSkeleton />;
	if (history.isError) {
		return <TimelineError message="Couldn't load the history." onRetry={() => void history.refetch()} />;
	}
	return (
		<ol className="flex flex-col gap-5">
			{history.data.data.map((item) => (
				<TimelineItem
					key={item.id}
					icon={ENTRIES[item.type].icon}
					occurredAt={item.occurredAt}
					by={item.actor?.id === user.id ? "You" : (item.actor?.name ?? "Someone")}
				>
					<p className="font-medium">{ENTRIES[item.type].label}</p>
					{item.reason && <p className="text-muted-foreground">“{item.reason}”</p>}
				</TimelineItem>
			))}
		</ol>
	);
}
