import { type ActivityAction, useActivityAction } from "@/features/activity/api/activity-queries";
import { useReviewCertificates } from "@/features/certificates";
import { isApiError } from "@/lib/api-client";
import { toast } from "@/lib/toast";

const UNDO_DURATION_MS = 10_000;

const DONE: Record<ActivityAction, string> = {
	approve: "approved and issued",
	reject: "rejected",
	resubmit: "sent for approval",
};

/** what puts the certificates back where they were; resubmitting has no undo */
const UNDO = { approve: "unapprove", reject: "submit" } as const;

function plural(count: number): string {
	return count === 1 ? "1 certificate" : `${count} certificates`;
}

/**
 * Runs an action on a feed item, with a success toast that offers Undo for approvals and
 * rejections. Errors are toasted and rethrown, so a dialog can stay open to retry.
 */
export function useActivityActions(workspaceId: string) {
	const mutation = useActivityAction(workspaceId);
	const review = useReviewCertificates(workspaceId);

	async function undo(action: keyof typeof UNDO, ids: string[]) {
		try {
			await review.mutateAsync({ action: UNDO[action], ids });
			toast.success("Undone");
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't undo. Please try again.");
		}
	}

	async function run(id: string, action: ActivityAction, reason?: string): Promise<void> {
		try {
			const { updated, ids } = await mutation.mutateAsync({ id, action, reason });
			if (updated === 0) {
				toast.info("Nothing left to do: someone already took care of these certificates");
				return;
			}
			toast.success(
				`${plural(updated)} ${DONE[action]}`,
				action === "resubmit"
					? undefined
					: {
							duration: UNDO_DURATION_MS,
							action: { label: "Undo", onClick: () => void undo(action, ids) },
						},
			);
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't update the certificates. Please try again.");
			throw e;
		}
	}

	return {
		run,
		/** the feed item and action in flight, to show its spinner */
		pending: mutation.isPending ? mutation.variables : undefined,
	};
}
