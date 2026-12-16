import { type SQL, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import type { DBOrTX } from "@/libs/types/db-types";
import type { ShareChannel } from "@/repositories/certificate-event";

export type AnalyticsScope = {
	workspaceId: string;
	/** only certificates of this template */
	certificateTemplateId?: string;
};
/** Whole UTC days, both included (`YYYY-MM-DD`). */
export type AnalyticsPeriod = { from: string; to: string };
export type AnalyticsInterval = "day" | "week" | "month";

/** Certificates, each counted once however often it was viewed, downloaded or shared. */
export type EngagementCounts = {
	issued: number;
	viewed: number;
	downloaded: number;
	shared: number;
};

const EVENT_COUNTS = sql`
	COUNT(DISTINCT e.certificate_id) FILTER (WHERE e.type = 'viewed')::int AS viewed,
	COUNT(DISTINCT e.certificate_id) FILTER (WHERE e.type = 'downloaded')::int AS downloaded,
	COUNT(DISTINCT e.certificate_id) FILTER (WHERE e.type = 'shared')::int AS shared`;

function within(column: SQL, { from, to }: AnalyticsPeriod): SQL {
	return sql`${column} >= ${from}::timestamp AT TIME ZONE 'UTC'
		AND ${column} < (${to}::timestamp + interval '1 day') AT TIME ZONE 'UTC'`;
}

/** Conditions on `certificate c`. */
function inScope({ workspaceId, certificateTemplateId }: AnalyticsScope): SQL {
	return certificateTemplateId
		? sql`c.workspace_id = ${workspaceId} AND c.certificate_template_id = ${certificateTemplateId}`
		: sql`c.workspace_id = ${workspaceId}`;
}

/** Certificates issued in the period (as `c`). */
function issuedIn(scope: AnalyticsScope, period: AnalyticsPeriod): SQL {
	return sql`FROM certificate c WHERE ${inScope(scope)} AND ${within(sql`c.issued_at`, period)}`;
}

/** What happened to certificates in the period (as `e`, with its certificate `c`). */
function eventsIn(scope: AnalyticsScope, period: AnalyticsPeriod): SQL {
	return sql`FROM certificate_event e JOIN certificate c ON c.id = e.certificate_id
		WHERE e.workspace_id = ${scope.workspaceId} AND ${inScope(scope)}
			AND ${within(sql`e.created_at`, period)}`;
}

export async function totals(
	scope: AnalyticsScope,
	period: AnalyticsPeriod,
	tx: DBOrTX = db,
): Promise<EngagementCounts> {
	const result = await tx.execute<EngagementCounts>(sql`
		SELECT (SELECT COUNT(*)::int ${issuedIn(scope, period)}) AS issued, ${EVENT_COUNTS}
		${eventsIn(scope, period)}
	`);
	return result.rows[0] ?? { issued: 0, viewed: 0, downloaded: 0, shared: 0 };
}

/** Counts per day, week (from Monday) or month, empty ones included. */
export async function series(
	scope: AnalyticsScope,
	period: AnalyticsPeriod,
	interval: AnalyticsInterval,
	tx: DBOrTX = db,
): Promise<(EngagementCounts & { periodStart: string })[]> {
	// a fixed set of values, so it can be part of the statement (GROUP BY needs the same expression)
	const unit = sql.raw(`'${interval}'`);
	const result = await tx.execute<EngagementCounts & { periodStart: string }>(sql`
		WITH periods AS (
			SELECT generate_series(
				date_trunc(${unit}, ${period.from}::timestamp),
				${period.to}::timestamp,
				('1 ' || ${unit})::interval
			) AS start
		),
		issued AS (
			SELECT date_trunc(${unit}, c.issued_at AT TIME ZONE 'UTC') AS start, COUNT(*)::int AS issued
			${issuedIn(scope, period)}
			GROUP BY 1
		),
		events AS (
			SELECT date_trunc(${unit}, e.created_at AT TIME ZONE 'UTC') AS start, ${EVENT_COUNTS}
			${eventsIn(scope, period)}
			GROUP BY 1
		)
		SELECT to_char(p.start, 'YYYY-MM-DD') AS "periodStart",
			COALESCE(i.issued, 0) AS issued,
			COALESCE(e.viewed, 0) AS viewed,
			COALESCE(e.downloaded, 0) AS downloaded,
			COALESCE(e.shared, 0) AS shared
		FROM periods p
		LEFT JOIN issued i ON i.start = p.start
		LEFT JOIN events e ON e.start = p.start
		ORDER BY p.start
	`);
	return result.rows;
}

/** Certificate templates with anything happening in the period, most viewed first. */
export async function byTemplate(
	scope: AnalyticsScope,
	period: AnalyticsPeriod,
	limit: number,
	tx: DBOrTX = db,
): Promise<(EngagementCounts & { id: string; name: string })[]> {
	const result = await tx.execute<EngagementCounts & { id: string; name: string }>(sql`
		WITH issued AS (
			SELECT c.certificate_template_id AS id, COUNT(*)::int AS issued
			${issuedIn(scope, period)}
			GROUP BY 1
		),
		events AS (
			SELECT c.certificate_template_id AS id, ${EVENT_COUNTS}
			${eventsIn(scope, period)}
			GROUP BY 1
		)
		SELECT t.id, t.name,
			COALESCE(i.issued, 0) AS issued,
			COALESCE(e.viewed, 0) AS viewed,
			COALESCE(e.downloaded, 0) AS downloaded,
			COALESCE(e.shared, 0) AS shared
		FROM issued i
		FULL JOIN events e ON e.id = i.id
		JOIN certificate_template t ON t.id = COALESCE(i.id, e.id)
		ORDER BY viewed DESC, issued DESC, t.name
		LIMIT ${limit}
	`);
	return result.rows;
}

export type EngagementChannel = "pdf" | "png" | ShareChannel;

/** How often certificates were downloaded per format and shared per channel, most first. */
export async function byChannel(
	scope: AnalyticsScope,
	period: AnalyticsPeriod,
	tx: DBOrTX = db,
): Promise<{ channel: EngagementChannel; count: number }[]> {
	const result = await tx.execute<{ channel: EngagementChannel; count: number }>(sql`
		SELECT COALESCE(e.channel, e.format) AS channel, COUNT(*)::int AS count
		${eventsIn(scope, period)}
			AND e.type IN ('downloaded', 'shared') AND COALESCE(e.channel, e.format) IS NOT NULL
		GROUP BY 1
		ORDER BY count DESC, channel
	`);
	return result.rows;
}

export type TopRecipient = { id: string; name: string; views: number; channels: ShareChannel[] };

/** Recipients whose certificates were viewed or shared in the period, most views first. */
export async function topRecipients(
	scope: AnalyticsScope,
	period: AnalyticsPeriod,
	limit: number,
	tx: DBOrTX = db,
): Promise<TopRecipient[]> {
	const result = await tx.execute<TopRecipient>(sql`
		WITH engaged AS (
			SELECT c.recipient_id AS id,
				COUNT(*) FILTER (WHERE e.type = 'viewed')::int AS views,
				COALESCE(
					array_agg(DISTINCT e.channel) FILTER (WHERE e.channel IS NOT NULL),
					'{}'
				) AS channels
			${eventsIn(scope, period)} AND e.type IN ('viewed', 'shared')
			GROUP BY 1
		)
		SELECT r.id, r.name, engaged.views, engaged.channels
		FROM engaged JOIN recipient r ON r.id = engaged.id AND NOT r.is_archived
		ORDER BY engaged.views DESC, r.name
		LIMIT ${limit}
	`);
	return result.rows;
}

export type ExpiringCounts = { in30Days: number; in60Days: number; in90Days: number };

/** Valid certificates that expire within 30, 60 and 90 days of `today` (each includes the last). */
export async function expiring(
	scope: AnalyticsScope,
	today: string,
	tx: DBOrTX = db,
): Promise<ExpiringCounts> {
	const result = await tx.execute<ExpiringCounts>(sql`
		SELECT
			COUNT(*) FILTER (WHERE c.expiration_date <= ${today}::date + 30)::int AS "in30Days",
			COUNT(*) FILTER (WHERE c.expiration_date <= ${today}::date + 60)::int AS "in60Days",
			COUNT(*)::int AS "in90Days"
		FROM certificate c
		WHERE ${inScope(scope)} AND NOT c.is_archived AND c.status = 'issued'
			AND c.expiration_date BETWEEN ${today}::date AND ${today}::date + 90
	`);
	return result.rows[0] ?? { in30Days: 0, in60Days: 0, in90Days: 0 };
}

/** Whether the workspace ever issued a certificate. */
export async function hasIssued(workspaceId: string, tx: DBOrTX = db): Promise<boolean> {
	const result = await tx.execute(sql`
		SELECT 1 FROM certificate WHERE workspace_id = ${workspaceId} AND issued_at IS NOT NULL LIMIT 1
	`);
	return result.rows.length > 0;
}
