import { queryOptions } from "@tanstack/react-query";
import {
	issuanceJobSchema,
	issuanceRowListSchema,
	issuanceSchema,
	starterColumnsSchema,
} from "@/features/certificates/schemas";
import { apiFetch, apiUrl } from "@/lib/api-client";

/** How often to poll a running job. */
const JOB_POLL_MS = 1000;

type RowPage = { limit: number; offset: number };

export const issuanceKeys = {
	all: ["issuances"] as const,
	detail: (workspaceId: string, id: string) => [...issuanceKeys.all, workspaceId, id] as const,
	rows: (workspaceId: string, id: string) => [...issuanceKeys.detail(workspaceId, id), "rows"] as const,
	rowPage: (workspaceId: string, id: string, page: RowPage, validity?: "valid") =>
		[...issuanceKeys.rows(workspaceId, id), page.limit, page.offset, validity ?? "all"] as const,
	job: (workspaceId: string, id: string) => [...issuanceKeys.detail(workspaceId, id), "job"] as const,
	starterColumns: (workspaceId: string, templateId: string) =>
		[...issuanceKeys.all, workspaceId, "starter-columns", templateId] as const,
};

const path = (id: string) => `/v1/issuances/${encodeURIComponent(id)}`;

export function issuanceQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: issuanceKeys.detail(workspaceId, id),
		queryFn: () => apiFetch(path(id), { schema: issuanceSchema }),
	});
}

/** One page of rows; `validity: "valid"` lists only rows ready to issue. */
export function issuanceRowsQueryOptions(workspaceId: string, id: string, page: RowPage, validity?: "valid") {
	const filter = validity ? `&validity=${validity}` : "";
	return queryOptions({
		queryKey: issuanceKeys.rowPage(workspaceId, id, page, validity),
		queryFn: () =>
			apiFetch(`${path(id)}/rows?limit=${page.limit}&offset=${page.offset}${filter}`, {
				schema: issuanceRowListSchema,
			}),
		placeholderData: (previous) => previous,
	});
}

/** Issuing progress; polls until the job finishes. */
export function issuanceJobQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: issuanceKeys.job(workspaceId, id),
		queryFn: () => apiFetch(`${path(id)}/job`, { schema: issuanceJobSchema }),
		refetchInterval: (query) => {
			const status = query.state.data?.status;
			return status === "succeeded" || status === "failed" ? false : JOB_POLL_MS;
		},
	});
}

/** Server-rendered preview of one row (the session cookie authorizes the image request). */
export function issuancePreviewUrl(id: string, rowId: string | undefined, format: "png" | "pdf"): string {
	const query = new URLSearchParams({ format });
	if (rowId) query.set("rowId", rowId);
	return apiUrl(`${path(id)}/preview?${query}`);
}

/**
 * The columns a new issuance from this template starts with (recipient name, email and the
 * attached design's attributes): the manual table's columns and the spreadsheet template's headers.
 */
export function starterColumnsQueryOptions(workspaceId: string, templateId: string) {
	return queryOptions({
		queryKey: issuanceKeys.starterColumns(workspaceId, templateId),
		queryFn: () =>
			apiFetch(`/v1/certificate-templates/${encodeURIComponent(templateId)}/columns`, {
				schema: starterColumnsSchema,
			}),
		staleTime: 30_000,
	});
}
