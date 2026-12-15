import { queryOptions } from "@tanstack/react-query";
import { certificateKeys, certificateListSchema } from "@/features/certificates";
import type { RecipientListParams } from "@/features/recipients/list-search";
import { activityListSchema, recipientDetailSchema, recipientListSchema } from "@/features/recipients/schemas";
import { apiFetch } from "@/lib/api-client";

export const recipientKeys = {
	all: ["recipients"] as const,
	lists: (workspaceId: string) => [...recipientKeys.all, "list", workspaceId] as const,
	list: (workspaceId: string, params: RecipientListParams) => [...recipientKeys.lists(workspaceId), params] as const,
	detail: (workspaceId: string, id: string) => [...recipientKeys.all, "detail", workspaceId, id] as const,
	activity: (workspaceId: string, id: string) => [...recipientKeys.all, "activity", workspaceId, id] as const,
};

function toQueryString(params: RecipientListParams): string {
	const query = new URLSearchParams({ limit: String(params.limit), offset: String(params.offset), sort: params.sort });
	if (params.search) query.set("search", params.search);
	if (params.certificateTemplateId) query.set("certificateTemplateId", params.certificateTemplateId.join(","));
	if (params.certificateTemplateIdNot) query.set("certificateTemplateIdNot", params.certificateTemplateIdNot.join(","));
	if (params.createdAtFrom) query.set("createdAtFrom", params.createdAtFrom);
	if (params.createdAtTo) query.set("createdAtTo", params.createdAtTo);
	return query.toString();
}

/** One page of the active workspace's recipients. */
export function recipientListQueryOptions(workspaceId: string, params: RecipientListParams) {
	return queryOptions({
		queryKey: recipientKeys.list(workspaceId, params),
		queryFn: () => apiFetch(`/v1/recipients?${toQueryString(params)}`, { schema: recipientListSchema }),
		// keep showing the previous page while the next loads, but never another workspace's
		placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[2] === workspaceId ? previous : undefined),
	});
}

export function recipientQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: recipientKeys.detail(workspaceId, id),
		queryFn: () => apiFetch(`/v1/recipients/${encodeURIComponent(id)}`, { schema: recipientDetailSchema }),
	});
}

// ponytail: first 100 certificates and activity items; a recipient rarely has more
const TAB_PAGE_SIZE = 100;

/** The recipient's certificates. Keyed under certificate lists so certificate changes refresh it. */
export function recipientCertificatesQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: [...certificateKeys.lists(workspaceId), { recipientId: id }] as const,
		queryFn: () =>
			apiFetch(`/v1/recipients/${encodeURIComponent(id)}/certificates?limit=${TAB_PAGE_SIZE}`, {
				schema: certificateListSchema,
			}),
	});
}

export function recipientActivityQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: recipientKeys.activity(workspaceId, id),
		queryFn: () =>
			apiFetch(`/v1/recipients/${encodeURIComponent(id)}/activity?limit=${TAB_PAGE_SIZE}`, {
				schema: activityListSchema,
			}),
	});
}
