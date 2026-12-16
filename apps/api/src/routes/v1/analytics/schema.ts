import { z } from "@hono/zod-openapi";
import { SHARE_CHANNELS } from "@/drizzle/schema";

const UUID_EXAMPLE = "2b1f6c0e-8a4d-4c55-9f0a-3e7d2a1b9c44";
const MAX_DAYS = 731;
const DAY_MS = 24 * 60 * 60 * 1000;

/** How many days `from`–`to` covers, both included. */
export function dayCount(from: string, to: string): number {
	return (Date.parse(to) - Date.parse(from)) / DAY_MS + 1;
}

export const AnalyticsQuerySchema = z
	.object({
		from: z.iso.date().openapi({ description: "First day (UTC)", example: "2026-11-04" }),
		to: z.iso.date().openapi({ description: "Last day (UTC), included", example: "2026-12-03" }),
		certificateTemplateId: z
			.uuid()
			.optional()
			.openapi({ description: "Only certificates of this template", example: UUID_EXAMPLE }),
	})
	.refine(({ from, to }) => dayCount(from, to) >= 1 && dayCount(from, to) <= MAX_DAYS, {
		message: "`to` must be on or after `from`, at most two years later",
		path: ["to"],
	});

const count = (description: string) => z.number().int().openapi({ description, example: 12 });

const EngagementCountsSchema = z
	.object({
		issued: count("Certificates issued"),
		viewed: count("Certificates whose public page was opened (each counted once)"),
		downloaded: count("Certificates downloaded (each counted once)"),
		shared: count("Certificates shared (each counted once)"),
	})
	.openapi("EngagementCounts");

export const AnalyticsOverviewSchema = z
	.object({
		hasIssued: z
			.boolean()
			.openapi({ description: "Whether the workspace ever issued a certificate", example: true }),
		totals: EngagementCountsSchema,
		previous: EngagementCountsSchema.openapi({
			description: "The same for the equally long period just before",
		}),
		interval: z
			.enum(["day", "week", "month"])
			.openapi({ description: "What one item of `series` covers", example: "day" }),
		series: EngagementCountsSchema.extend({
			periodStart: z.iso
				.date()
				.openapi({ description: "First day of the day, week or month", example: "2026-11-04" }),
		}).array(),
		templates: EngagementCountsSchema.extend({
			id: z.uuid().openapi({ description: "Certificate template id", example: UUID_EXAMPLE }),
			name: z.string().openapi({ description: "Its name", example: "The AI Notes" }),
		})
			.array()
			.openapi({ description: "The 10 most viewed certificate templates" }),
		channels: z
			.object({
				channel: z
					.enum(["pdf", "png", ...SHARE_CHANNELS])
					.openapi({ description: "Download format or where it was shared", example: "linkedin" }),
				count: count("How often"),
			})
			.array(),
		topRecipients: z
			.object({
				id: z.uuid().openapi({ description: "Recipient id", example: UUID_EXAMPLE }),
				name: z.string().openapi({ description: "Their name", example: "Ishaan Gupta" }),
				views: count("Views of their certificates"),
				channels: z
					.enum(SHARE_CHANNELS)
					.array()
					.openapi({ description: "Where their certificates were shared", example: ["linkedin"] }),
			})
			.array()
			.openapi({ description: "The 10 recipients with the most views" }),
		expiring: z
			.object({
				in30Days: count("Expire within 30 days"),
				in60Days: count("Expire within 60 days"),
				in90Days: count("Expire within 90 days"),
			})
			.openapi({ description: "Valid certificates expiring soon, counted from today" }),
	})
	.openapi("AnalyticsOverview");
