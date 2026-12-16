import type { z } from "@hono/zod-openapi";
import { createRoute } from "@hono/zod-openapi";
import { redisCache } from "@/libs/cache";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { todayIso } from "@/libs/issuance/validation";
import { CACHE_STATUS_HEADER } from "@/middlewares/cache-status";
import { requirePermission } from "@/middlewares/rbac";
import {
	type AnalyticsInterval,
	type AnalyticsPeriod,
	byChannel,
	byTemplate,
	expiring,
	hasIssued,
	series,
	topRecipients,
	totals,
} from "@/repositories/analytics";
import type { analyticsApi } from "./index";
import { AnalyticsOverviewSchema, AnalyticsQuerySchema, dayCount } from "./schema";

const CACHE_TTL = 30; // seconds: views and shares don't invalidate it
const TOP = 10;
const DAY_MS = 24 * 60 * 60 * 1000;

type AnalyticsOverview = z.output<typeof AnalyticsOverviewSchema>;

/** The equally long period just before. */
function previousPeriod({ from, to }: AnalyticsPeriod): AnalyticsPeriod {
	const daysBefore = (days: number) =>
		new Date(Date.parse(from) - days * DAY_MS).toISOString().slice(0, 10);
	return { from: daysBefore(dayCount(from, to)), to: daysBefore(1) };
}

function intervalFor(days: number): AnalyticsInterval {
	if (days <= 31) return "day";
	return days <= 92 ? "week" : "month";
}

const route = createRoute({
	method: "get",
	tags: ["analytics"],
	summary: "Analytics overview",
	description:
		"Certificates issued, viewed, downloaded and shared in a period: totals against the period before, over time, per certificate template, per channel and per recipient. Cached for 30 seconds.",
	path: "/overview",
	middleware: [requirePermission("certificate", "view")] as const,
	request: { query: AnalyticsQuerySchema },
	responses: {
		200: {
			description: "The overview",
			content: { "application/json": { schema: AnalyticsOverviewSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetAnalyticsOverview = (api: typeof analyticsApi) =>
	api.openapi(route, async (c) => {
		const { certificateTemplateId, ...period } = c.req.valid("query");
		const workspaceId = c.get("workspace").id;
		const scope = { workspaceId, certificateTemplateId };
		const cacheKey = redisCache.generateCacheKey("GET", c.req.path, { ...scope, ...period });
		try {
			const cached = await redisCache.get<AnalyticsOverview>(cacheKey);
			if (cached) {
				c.header(CACHE_STATUS_HEADER, "HIT");
				return c.json(cached, 200);
			}
		} catch (err) {
			console.error("❌ [analytics] cache read failed:", err instanceof Error ? err.message : err);
		}

		const interval = intervalFor(dayCount(period.from, period.to));
		const [any, now, before, overTime, templates, channels, recipients, soon] = await Promise.all([
			hasIssued(workspaceId),
			totals(scope, period),
			totals(scope, previousPeriod(period)),
			series(scope, period, interval),
			byTemplate(scope, period, TOP),
			byChannel(scope, period),
			topRecipients(scope, period, TOP),
			expiring(scope, todayIso()),
		]);
		const body: AnalyticsOverview = {
			hasIssued: any,
			totals: now,
			previous: before,
			interval,
			series: overTime,
			templates,
			channels,
			topRecipients: recipients,
			expiring: soon,
		};
		// the first certificates should show up right away
		if (!any) return c.json(body, 200);
		try {
			await redisCache.set(cacheKey, body, CACHE_TTL);
		} catch (err) {
			console.error("❌ [analytics] cache write failed:", err instanceof Error ? err.message : err);
		}
		return c.json(body, 200);
	});
