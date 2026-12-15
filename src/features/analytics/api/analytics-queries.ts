import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { workspaceKeys } from "@/lib/workspace";

const countsSchema = z.object({
	issued: z.number(),
	viewed: z.number(),
	downloaded: z.number(),
	shared: z.number(),
});
export type AnalyticsMetric = keyof z.infer<typeof countsSchema>;

const shareChannelSchema = z.enum(["linkedin", "linkedin_profile", "x", "facebook", "link"]);

const analyticsOverviewSchema = z.object({
	hasIssued: z.boolean(),
	totals: countsSchema,
	previous: countsSchema,
	interval: z.enum(["day", "week", "month"]),
	series: countsSchema.extend({ periodStart: z.iso.date() }).array(),
	templates: countsSchema.extend({ id: z.string(), name: z.string() }).array(),
	channels: z.object({ channel: z.enum(["pdf", "png", ...shareChannelSchema.options]), count: z.number() }).array(),
	topRecipients: z
		.object({ id: z.string(), name: z.string(), views: z.number(), channels: shareChannelSchema.array() })
		.array(),
	expiring: z.object({ in30Days: z.number(), in60Days: z.number(), in90Days: z.number() }),
});
export type AnalyticsOverview = z.infer<typeof analyticsOverviewSchema>;

export type AnalyticsParams = {
	/** UTC days, both included */
	from: string;
	to: string;
	certificateTemplateId?: string;
};

export function analyticsOverviewQueryOptions(workspaceId: string, params: AnalyticsParams) {
	const query = new URLSearchParams({ from: params.from, to: params.to });
	if (params.certificateTemplateId) query.set("certificateTemplateId", params.certificateTemplateId);
	return queryOptions({
		queryKey: [...workspaceKeys.analytics(workspaceId), params] as const,
		queryFn: () => apiFetch(`/v1/analytics/overview?${query}`, { schema: analyticsOverviewSchema }),
		// keep showing the previous numbers while a filter loads, but never another workspace's
		placeholderData: (previous, previousQuery) =>
			previousQuery?.queryKey[2] === workspaceId ? previous : undefined,
	});
}
