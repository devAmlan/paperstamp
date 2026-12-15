import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

const exportSchema = z.object({
	id: z.string(),
	resource: z.enum(["certificates"]),
	format: z.enum(["csv", "json", "pdf", "png"]),
	fileName: z.string(),
	contentType: z.string(),
	sizeBytes: z.number(),
	itemCount: z.number(),
	createdAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
	expiresAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});
export type DataExport = z.infer<typeof exportSchema>;

const exportListSchema = z.object({
	data: z.array(exportSchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

/** Exports are kept this long (matches the backend's retention). */
export const EXPORT_RETENTION_DAYS = 14;

// ponytail: one page of 100; exports expire after 14 days, so the history stays short
const PAGE_SIZE = 100;

export const exportKeys = {
	list: (workspaceId: string) => ["exports", workspaceId] as const,
};

/** The signed-in person's own exports in the active workspace, newest first. */
export function exportsQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: exportKeys.list(workspaceId),
		queryFn: () => apiFetch(`/v1/exports?limit=${PAGE_SIZE}`, { schema: exportListSchema }),
	});
}
