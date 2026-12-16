import { useMutation, useQueryClient } from "@tanstack/react-query";
import { designKeys } from "@/features/designs/api/design-queries";
import { type Design, type DesignKind, designSchema } from "@/features/designs/schemas";
import { apiFetch } from "@/lib/api-client";
import type { DesignDocument } from "@paperstamp/shared/design-document";

export type CreateDesignValues = { name: string; kind: DesignKind; document: DesignDocument };
export type UpdateDesignValues = Partial<CreateDesignValues> & { isPrivate?: boolean };

/** Caches the saved design and marks every list of the workspace stale. */
function useSyncDesignCache(workspaceId: string) {
	const queryClient = useQueryClient();
	return (design: Design) => {
		queryClient.setQueryData(designKeys.detail(workspaceId, design.id), design);
		return queryClient.invalidateQueries({ queryKey: designKeys.lists(workspaceId) });
	};
}

/** Creates a design as a draft: private until it's published (made public). */
export function useCreateDesign(workspaceId: string) {
	const syncCache = useSyncDesignCache(workspaceId);
	return useMutation({
		mutationFn: (values: CreateDesignValues) =>
			apiFetch("/v1/designs", { method: "POST", body: { ...values, isPrivate: true }, schema: designSchema }),
		onSuccess: syncCache,
	});
}

export function useUpdateDesign(workspaceId: string, id: string) {
	const syncCache = useSyncDesignCache(workspaceId);
	return useMutation({
		mutationFn: (values: UpdateDesignValues) =>
			apiFetch(`/v1/designs/${encodeURIComponent(id)}`, {
				method: "PATCH",
				body: values,
				schema: designSchema,
			}),
		onSuccess: syncCache,
	});
}

/** Publishes a design (public) or turns it back into a draft (private: only its creator sees it, and only they can do this). */
export function useSetDesignPrivacy(workspaceId: string) {
	const syncCache = useSyncDesignCache(workspaceId);
	return useMutation({
		mutationFn: ({ id, isPrivate }: { id: string; isPrivate: boolean }) =>
			apiFetch(`/v1/designs/${encodeURIComponent(id)}`, {
				method: "PATCH",
				body: { isPrivate },
				schema: designSchema,
			}),
		onSuccess: syncCache,
	});
}

/** Copies a design; the copy is a draft, belongs to the caller and is named "Copy of …" unless `name` is given. */
export function useDuplicateDesign(workspaceId: string) {
	const syncCache = useSyncDesignCache(workspaceId);
	return useMutation({
		mutationFn: ({ id, name }: { id: string; name?: string }) =>
			apiFetch(`/v1/designs/${encodeURIComponent(id)}/duplicate`, {
				method: "POST",
				body: name === undefined ? undefined : { name },
				schema: designSchema,
			}),
		onSuccess: syncCache,
	});
}

/** Deletes (archives) a design: your own, or anyone's for the owner; the server answers 403 otherwise. */
export function useDeleteDesign(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => apiFetch(`/v1/designs/${encodeURIComponent(id)}`, { method: "DELETE" }),
		onSuccess: (_result, id) => {
			queryClient.removeQueries({ queryKey: designKeys.detail(workspaceId, id) });
			return queryClient.invalidateQueries({ queryKey: designKeys.lists(workspaceId) });
		},
	});
}
