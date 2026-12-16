import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { certificateKeys } from "@/features/certificates";
import { recipientKeys } from "@/features/recipients/api/recipient-queries";
import { recipientSchema } from "@/features/recipients/schemas";
import { apiFetch } from "@/lib/api-client";

const bulkDeleteResultSchema = z.object({
	deletedRecipients: z.number().int(),
	deletedCertificates: z.number().int(),
});

/** Deletes recipients with all their certificates. */
export function useDeleteRecipients(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (ids: string[]) =>
			apiFetch("/v1/recipients/bulk-delete", { method: "POST", body: { ids }, schema: bulkDeleteResultSchema }),
		onSuccess: async (_result, ids) => {
			for (const id of ids) queryClient.removeQueries({ queryKey: recipientKeys.detail(workspaceId, id) });
			await Promise.all([
				queryClient.invalidateQueries({ queryKey: recipientKeys.lists(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: certificateKeys.all }),
			]);
		},
	});
}

export function useRenameRecipient(workspaceId: string, id: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (name: string) =>
			apiFetch(`/v1/recipients/${encodeURIComponent(id)}`, { method: "PATCH", body: { name }, schema: recipientSchema }),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: recipientKeys.detail(workspaceId, id) }),
				queryClient.invalidateQueries({ queryKey: recipientKeys.lists(workspaceId) }),
			]),
	});
}
