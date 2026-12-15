import { toast } from "@/lib/toast";
import { type ReviewAction, useReviewCertificates } from "@/features/certificates/api/certificate-mutations";
import { isApiError } from "@/lib/api-client";
import type { IssuedCertificate } from "@/lib/certificate-types";

type ReviewStep = { action: ReviewAction; ids: string[]; reason?: string };

const UNDO_DURATION_MS = 10_000;

const DONE: Record<ReviewAction, string> = {
	approve: "approved and issued",
	reject: "rejected",
	submit: "sent for approval",
	unapprove: "moved back to waiting for approval",
};

function plural(count: number): string {
	return count === 1 ? "1 certificate" : `${count} certificates`;
}

/** What puts each certificate back where it was before `action`; empty when it can't be undone. */
function undoSteps(action: ReviewAction, certificates: readonly IssuedCertificate[]): ReviewStep[] {
	const steps = new Map<string, ReviewStep>();
	function add(step: Omit<ReviewStep, "ids">, id: string) {
		const key = `${step.action}/${step.reason ?? ""}`;
		const existing = steps.get(key);
		if (existing) existing.ids.push(id);
		else steps.set(key, { ...step, ids: [id] });
	}
	for (const c of certificates) {
		const state = c.status.state;
		if (action === "approve" && state === "pending_approval") add({ action: "unapprove" }, c.id);
		else if (action === "approve" && state === "rejected") {
			add({ action: "reject", reason: c.status.rejectionReason ?? undefined }, c.id);
		} else if (action === "reject" && state === "pending_approval") add({ action: "submit" }, c.id);
		else if (action === "reject" && state === "issued") add({ action: "approve" }, c.id);
	}
	return [...steps.values()];
}

/**
 * Approve / reject / send for approval, with a success toast that offers Undo for approvals and
 * rejections. Errors are toasted and rethrown, so a dialog can stay open to retry.
 */
export function useReviewWithUndo(workspaceId: string) {
	const review = useReviewCertificates(workspaceId);

	async function undo(steps: readonly ReviewStep[]) {
		try {
			for (const step of steps) await review.mutateAsync(step);
			toast.success("Undone");
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't undo. Please try again.");
		}
	}

	async function reviewWithUndo(
		action: ReviewAction,
		certificates: readonly IssuedCertificate[],
		reason?: string,
	): Promise<void> {
		// captured before the change: the lists refetch with the new statuses afterwards
		const steps = undoSteps(action, certificates);
		try {
			const { updated } = await review.mutateAsync({ action, ids: certificates.map((c) => c.id), reason });
			toast.success(
				`${plural(updated)} ${DONE[action]}`,
				updated > 0 && steps.length > 0
					? {
							duration: UNDO_DURATION_MS,
							action: { label: "Undo", onClick: () => void undo(steps) },
						}
					: undefined,
			);
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't update the certificates. Please try again.");
			throw e;
		}
	}

	return { review, reviewWithUndo };
}
