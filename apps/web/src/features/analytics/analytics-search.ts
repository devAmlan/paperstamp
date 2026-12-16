import { z } from "zod";
import type { AnalyticsParams } from "@/features/analytics/api/analytics-queries";

export const ANALYTICS_RANGES = {
	"7d": { label: "Last 7 days", days: 7 },
	"30d": { label: "Last 30 days", days: 30 },
	"90d": { label: "Last 90 days", days: 90 },
	"12m": { label: "Last 12 months", days: 365 },
} as const;

export const analyticsRangeSchema = z.enum(["7d", "30d", "90d", "12m"]);
export type AnalyticsRange = z.infer<typeof analyticsRangeSchema>;
export const DEFAULT_ANALYTICS_RANGE: AnalyticsRange = "30d";

/** URL search params of `/analytics`; invalid values are dropped. */
export const analyticsSearchSchema = z.object({
	range: analyticsRangeSchema.optional().catch(undefined),
	templateId: z.uuid().optional().catch(undefined),
});
export type AnalyticsSearch = z.infer<typeof analyticsSearchSchema>;

const DAY_MS = 24 * 60 * 60 * 1000;

export function toAnalyticsParams(search: AnalyticsSearch, today: Date): AnalyticsParams {
	const { days } = ANALYTICS_RANGES[search.range ?? DEFAULT_ANALYTICS_RANGE];
	const utcDay = (daysAgo: number) => new Date(today.getTime() - daysAgo * DAY_MS).toISOString().slice(0, 10);
	return { from: utcDay(days - 1), to: utcDay(0), certificateTemplateId: search.templateId };
}
