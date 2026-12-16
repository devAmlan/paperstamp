import { useMutation, useQueryClient } from "@tanstack/react-query";
import { templateKeys } from "@/features/certificate-templates/api/template-queries";
import {
	type CertificateTemplate,
	certificateTemplateSchema,
	type TemplateBody,
} from "@/features/certificate-templates/schemas";
import { designKeys } from "@/features/designs";
import { apiFetch } from "@/lib/api-client";

/**
 * Caches the saved template and marks lists stale: template lists, and design lists, which show
 * how many templates use each design.
 */
function useSyncTemplateCache(workspaceId: string) {
	const queryClient = useQueryClient();
	return (template?: CertificateTemplate) => {
		if (template) queryClient.setQueryData(templateKeys.detail(workspaceId, template.id), template);
		return Promise.all([
			queryClient.invalidateQueries({ queryKey: templateKeys.lists(workspaceId) }),
			queryClient.invalidateQueries({ queryKey: designKeys.lists(workspaceId) }),
		]);
	};
}

export function useCreateTemplate(workspaceId: string) {
	const syncCache = useSyncTemplateCache(workspaceId);
	return useMutation({
		mutationFn: (body: TemplateBody) =>
			apiFetch("/v1/certificate-templates", { method: "POST", body, schema: certificateTemplateSchema }),
		onSuccess: (template) => syncCache(template),
	});
}

export function useUpdateTemplate(workspaceId: string, id: string) {
	const syncCache = useSyncTemplateCache(workspaceId);
	return useMutation({
		mutationFn: (body: Partial<TemplateBody>) =>
			apiFetch(`/v1/certificate-templates/${encodeURIComponent(id)}`, {
				method: "PATCH",
				body,
				schema: certificateTemplateSchema,
			}),
		onSuccess: (template) => syncCache(template),
	});
}

/** Copies a template; the copy is "Copy of …" (numbered if taken) unless `name` is given. */
export function useCopyTemplate(workspaceId: string) {
	const syncCache = useSyncTemplateCache(workspaceId);
	return useMutation({
		mutationFn: ({ id, name }: { id: string; name?: string }) =>
			apiFetch(`/v1/certificate-templates/${encodeURIComponent(id)}/copy`, {
				method: "POST",
				body: name === undefined ? undefined : { name },
				schema: certificateTemplateSchema,
			}),
		onSuccess: (template) => syncCache(template),
	});
}

/** Deletes (archives) a template. Owners and admins only; the server answers 403 otherwise. */
export function useDeleteTemplate(workspaceId: string) {
	const queryClient = useQueryClient();
	const syncCache = useSyncTemplateCache(workspaceId);
	return useMutation({
		mutationFn: (id: string) =>
			apiFetch(`/v1/certificate-templates/${encodeURIComponent(id)}`, { method: "DELETE" }),
		onSuccess: (_result, id) => {
			queryClient.removeQueries({ queryKey: templateKeys.detail(workspaceId, id) });
			return syncCache();
		},
	});
}
