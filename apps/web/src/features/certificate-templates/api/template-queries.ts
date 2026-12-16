import { queryOptions } from "@tanstack/react-query";
import {
	certificateTemplateListSchema,
	certificateTemplateSchema,
	templateOptionsSchema,
} from "@/features/certificate-templates/schemas";
import type { TemplateListParams } from "@/features/certificate-templates/list-search";
import { apiFetch } from "@/lib/api-client";

/** Keys include the workspace id so switching workspace never shows the previous one's templates. */
export const templateKeys = {
	all: ["certificate-templates"] as const,
	options: () => [...templateKeys.all, "options"] as const,
	lists: (workspaceId: string) => [...templateKeys.all, "list", workspaceId] as const,
	list: (workspaceId: string, params: TemplateListParams) => [...templateKeys.lists(workspaceId), params] as const,
	detail: (workspaceId: string, id: string) => [...templateKeys.all, "detail", workspaceId, id] as const,
};

function toQueryString(params: TemplateListParams): string {
	const query = new URLSearchParams({
		limit: String(params.limit),
		offset: String(params.offset),
		sort: params.sort,
	});
	if (params.search) query.set("search", params.search);
	if (params.createdAtFrom) query.set("createdAtFrom", params.createdAtFrom);
	if (params.createdAtTo) query.set("createdAtTo", params.createdAtTo);
	if (params.designId) query.set("designId", params.designId.join(","));
	if (params.designIdNot) query.set("designIdNot", params.designIdNot.join(","));
	return query.toString();
}

/** Labels for type, level, format and duration unit; these only change with a deploy. */
export const templateOptionsQueryOptions = queryOptions({
	queryKey: templateKeys.options(),
	queryFn: () => apiFetch("/v1/certificate-templates/options", { schema: templateOptionsSchema }),
	staleTime: Number.POSITIVE_INFINITY,
});

/** One page of the active workspace's certificate templates. */
export function templateListQueryOptions(workspaceId: string, params: TemplateListParams) {
	return queryOptions({
		queryKey: templateKeys.list(workspaceId, params),
		queryFn: () =>
			apiFetch(`/v1/certificate-templates?${toQueryString(params)}`, { schema: certificateTemplateListSchema }),
		// keep showing the previous page while the next loads, but never another workspace's
		placeholderData: (previous, previousQuery) =>
			previousQuery?.queryKey[2] === workspaceId ? previous : undefined,
	});
}

export function templateDetailQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: templateKeys.detail(workspaceId, id),
		queryFn: () =>
			apiFetch(`/v1/certificate-templates/${encodeURIComponent(id)}`, { schema: certificateTemplateSchema }),
	});
}
