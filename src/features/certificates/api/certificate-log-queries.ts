import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { certificateKeys } from "@/features/certificates/api/certificate-queries";
import { apiFetch } from "@/lib/api-client";
import { ENGAGEMENT_CHANNELS } from "@/lib/engagement-channels";

const occurredAt = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

const historySchema = z.object({
	data: z.array(
		z.object({
			id: z.string(),
			type: z.enum([
				"issued",
				"submitted_for_approval",
				"approved",
				"rejected",
				"resubmitted",
				"unapproved",
				"deleted",
			]),
			actor: z.object({ id: z.string(), name: z.string() }).nullable(),
			reason: z.string().nullable(),
			occurredAt,
		}),
	),
});
export type CertificateHistoryItem = z.infer<typeof historySchema>["data"][number];

const engagementKindSchema = z.object({
	type: z.enum(["viewed", "downloaded", "shared"]),
	channel: z.enum(ENGAGEMENT_CHANNELS).nullable(),
});
export type EngagementKind = z.infer<typeof engagementKindSchema>;

const engagementSchema = z.object({
	counts: z.array(engagementKindSchema.extend({ count: z.number() })),
	events: z.array(engagementKindSchema.extend({ id: z.string(), occurredAt })),
});

// both keys are under the certificate's own, so whatever refreshes it refreshes them

/** Who issued and reviewed a certificate, newest first. */
export function certificateHistoryQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: [...certificateKeys.detail(workspaceId, id), "history"] as const,
		queryFn: () => apiFetch(`/v1/certificates/${encodeURIComponent(id)}/history`, { schema: historySchema }),
	});
}

/** Views, downloads and shares of a certificate's public page. */
export function certificateEngagementQueryOptions(workspaceId: string, id: string) {
	return queryOptions({
		queryKey: [...certificateKeys.detail(workspaceId, id), "engagement"] as const,
		queryFn: () => apiFetch(`/v1/certificates/${encodeURIComponent(id)}/engagement`, { schema: engagementSchema }),
		// nothing announces views and shares: refetch whenever the tab is opened
		staleTime: 0,
	});
}
