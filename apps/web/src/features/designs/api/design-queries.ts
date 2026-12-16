import { queryOptions } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import { designListSchema, designSchema } from "@/features/designs/schemas";
import type { DesignListParams } from "@/features/designs/list-search";

/** Keys include the workspace id so switching workspace never shows the previous one's designs. */
export const designKeys = {
	all: ["designs"] as const,
	lists: (workspaceId: string) => [...designKeys.all, "list", workspaceId] as const,
	list: (workspaceId: string, params: DesignListParams) =>
		[...designKeys.lists(workspaceId), params] as const,
	detail: (workspaceId: string, id: string) =>
		[...designKeys.all, "detail", workspaceId, id] as const,
};

function toQueryString(params: DesignListParams): string {
	const query = new URLSearchParams({
		limit: String(params.limit),
		offset: String(params.offset),
		sort: params.sort,
	});
	if (params.search) query.set("search", params.search);
	if (params.kind) query.set("kind", params.kind.join(","));
	if (params.kindNot) query.set("kindNot", params.kindNot.join(","));
	if (params.createdAtFrom) query.set("createdAtFrom", params.createdAtFrom);
	if (params.createdAtTo) query.set("createdAtTo", params.createdAtTo);
	if (params.usedInTemplate !== undefined) query.set("usedInTemplate", String(params.usedInTemplate));
	return query.toString();
}

/** One page of the active workspace's designs. */
export function designListQueryOptions(workspaceId: string, params: DesignListParams) {
	return queryOptions({
		queryKey: designKeys.list(workspaceId, params),
		queryFn: () => apiFetch(`/v1/designs?${toQueryString(params)}`, { schema: designListSchema }),
		// keep showing the previous page while the next loads, but never another workspace's
		placeholderData: (previous, previousQuery) =>
			previousQuery?.queryKey[2] === workspaceId ? previous : undefined,
	});
}

/** One design with its document. */
export function designDetailQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: designKeys.detail(workspaceId, id),
		queryFn: () => apiFetch(`/v1/designs/${encodeURIComponent(id)}`, { schema: designSchema }),
	});
}
