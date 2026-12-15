import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { certificateKeys } from "@/features/certificates/api/certificate-queries";
import { apiFetch } from "@/lib/api-client";

const bulkDeleteResultSchema = z.object({ deleted: z.number().int() });

/** Deletes (archives) certificates in one request; lists refetch, deleted details are dropped. */
export function useDeleteCertificates(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (ids: string[]) =>
			apiFetch("/v1/certificates/bulk-delete", { method: "POST", body: { ids }, schema: bulkDeleteResultSchema }),
		onSuccess: (_result, ids) => {
			for (const id of ids) queryClient.removeQueries({ queryKey: certificateKeys.detail(workspaceId, id) });
			return queryClient.invalidateQueries({ queryKey: certificateKeys.lists(workspaceId) });
		},
	});
}

const reviewResultSchema = z.object({ updated: z.number().int(), skipped: z.number().int() });

export type ReviewAction = "approve" | "reject" | "submit" | "unapprove";

const REVIEW_PATHS: Record<ReviewAction, string> = {
	approve: "/v1/certificates/bulk-approve",
	reject: "/v1/certificates/bulk-reject",
	submit: "/v1/certificates/bulk-submit",
	unapprove: "/v1/certificates/bulk-unapprove",
};

/**
 * Approval: an owner approves (issues) pending or rejected certificates, rejects pending or issued
 * ones, or unapproves (undoes an approval); anyone sends rejected ones back for approval. Lists, details and the usage meter refresh afterwards.
 */
export function useReviewCertificates(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ action, ids, reason }: { action: ReviewAction; ids: string[]; reason?: string }) =>
			apiFetch(REVIEW_PATHS[action], {
				method: "POST",
				body: action === "reject" ? { ids, reason: reason || undefined } : { ids },
				schema: reviewResultSchema,
			}),
		onSuccess: (_result, { ids }) =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: certificateKeys.lists(workspaceId) }),
				...ids.map((id) =>
					queryClient.invalidateQueries({ queryKey: certificateKeys.detail(workspaceId, id), exact: true }),
				),
			]),
	});
}
