import { and, desc, eq, gt, inArray, or, type SQL, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import {
	activitySeen,
	certificate,
	certificateTemplate,
	issuance,
	user,
	workspaceActivity,
} from "@/drizzle/schema";
import type { DBOrTX } from "@/libs/types/db-types";
import type { CertificateStatus } from "@/repositories/certificate";

export type ActivityType = (typeof workspaceActivity.$inferSelect)["type"];
export type ActivityRow = typeof workspaceActivity.$inferSelect;

export type ActivityCreateData = {
	workspaceId: string;
	actorId: string | null;
	type: ActivityType;
	count: number;
	issuanceId?: string | null;
	certificateIds?: readonly string[];
	reason?: string | null;
};

/**
 * Records what someone did. An issuing job's batches add up in one row per issuance and type,
 * which moves to the top of the feed with each batch.
 */
export async function record(data: ActivityCreateData, tx: DBOrTX = db): Promise<void> {
	const values = {
		workspaceId: data.workspaceId,
		actorId: data.actorId,
		type: data.type,
		count: data.count,
		issuanceId: data.issuanceId ?? null,
		certificateIds: [...(data.certificateIds ?? [])],
		reason: data.reason ?? null,
	};
	if (!values.issuanceId) {
		await tx.insert(workspaceActivity).values(values);
		return;
	}
	await tx
		.insert(workspaceActivity)
		.values(values)
		.onConflictDoUpdate({
			target: [workspaceActivity.issuanceId, workspaceActivity.type],
			set: {
				count: sql`${workspaceActivity.count} + excluded.count`,
				createdAt: sql`NOW()`,
			},
		});
}

/** The status an activity's certificates are in while someone still has to act on them. */
export function openStatus(type: ActivityType): CertificateStatus | null {
	switch (type) {
		case "submitted_for_approval":
		case "resubmitted":
		case "unapproved":
			return "pending_approval";
		case "rejected":
			return "rejected";
		case "issued":
		case "approved":
		case "deleted":
			return null;
		default: {
			const unknown: never = type;
			throw new Error(`Unknown activity type: ${String(unknown)}`);
		}
	}
}

/** the certificates an activity covers (by id, or by its issuance), live in its workspace */
function coveredBy(activity: {
	workspaceId: SQL | string;
	certificateIds: SQL | readonly string[];
	issuanceId: SQL | string | null;
}): SQL {
	return sql`${certificate.workspaceId} = ${activity.workspaceId}
		AND ${certificate.isArchived} = false
		AND (${certificate.id} = ANY(${activity.certificateIds}::uuid[])
			OR ${certificate.issuanceId} = ${activity.issuanceId})`;
}

/** how many of the row's certificates still wait for someone (0 when nothing is open) */
const openCount = sql<number>`(
	SELECT COUNT(*)::int FROM ${certificate}
	WHERE ${coveredBy({
		workspaceId: sql`${workspaceActivity.workspaceId}`,
		certificateIds: sql`${workspaceActivity.certificateIds}`,
		issuanceId: sql`${workspaceActivity.issuanceId}`,
	})}
		AND ${certificate.status}::text = (CASE ${workspaceActivity.type}
			WHEN 'submitted_for_approval' THEN 'pending_approval'
			WHEN 'resubmitted' THEN 'pending_approval'
			WHEN 'unapproved' THEN 'pending_approval'
			WHEN 'rejected' THEN 'rejected'
		END)
)`;

/** One line of the feed: something the team did to certificates. */
export type ActivityItem = {
	id: string;
	type: ActivityType;
	count: number;
	createdAt: Date;
	actor: { id: string; name: string } | null;
	/** the template an issuing job used */
	certificateTemplateName: string | null;
	reason: string | null;
	/** how many of its certificates still wait for approval (or, when rejected, for resubmission) */
	openCount: number;
};

export type ActivityFilters = { limit: number; offset: number };

/** What the team did in the workspace, newest first. Recipient engagement is in `certificate_event`. */
export async function findRecent(
	workspaceId: string,
	filters: ActivityFilters,
	tx: DBOrTX = db,
): Promise<{ data: ActivityItem[]; total: number }> {
	const where = eq(workspaceActivity.workspaceId, workspaceId);
	const [data, [count]] = await Promise.all([
		tx
			.select({
				id: workspaceActivity.id,
				type: workspaceActivity.type,
				count: workspaceActivity.count,
				createdAt: workspaceActivity.createdAt,
				actor: { id: user.id, name: user.name },
				certificateTemplateName: certificateTemplate.name,
				reason: workspaceActivity.reason,
				openCount,
			})
			.from(workspaceActivity)
			.leftJoin(user, eq(user.id, workspaceActivity.actorId))
			.leftJoin(issuance, eq(issuance.id, workspaceActivity.issuanceId))
			.leftJoin(certificateTemplate, eq(certificateTemplate.id, issuance.certificateTemplateId))
			.where(where)
			.orderBy(desc(workspaceActivity.createdAt), desc(workspaceActivity.id))
			.limit(filters.limit)
			.offset(filters.offset),
		tx.select({ total: sql<number>`COUNT(*)::int` }).from(workspaceActivity).where(where),
	]);
	return { data, total: Number(count?.total ?? 0) };
}

export async function findById(
	id: string,
	workspaceId: string,
	tx: DBOrTX = db,
): Promise<ActivityRow | null> {
	const [row] = await tx
		.select()
		.from(workspaceActivity)
		.where(and(eq(workspaceActivity.id, id), eq(workspaceActivity.workspaceId, workspaceId)));
	return row ?? null;
}

/** Ids of the activity's certificates that are still in `status`, by name. */
export async function findCoveredIds(
	activity: ActivityRow,
	status: CertificateStatus,
	tx: DBOrTX = db,
): Promise<string[]> {
	const conditions: SQL[] = [
		eq(certificate.workspaceId, activity.workspaceId),
		eq(certificate.isArchived, false),
		eq(certificate.status, status),
	];
	const covers = or(
		activity.certificateIds.length > 0
			? inArray(certificate.id, activity.certificateIds)
			: undefined,
		activity.issuanceId ? eq(certificate.issuanceId, activity.issuanceId) : undefined,
	);
	if (!covers) return [];
	const rows = await tx
		.select({ id: certificate.id })
		.from(certificate)
		.where(and(...conditions, covers))
		.orderBy(sql`lower(${certificate.name})`, certificate.id);
	return rows.map((r) => r.id);
}

/** When the user last opened the workspace's activity, or `null` if never. */
export async function findSeenAt(
	userId: string,
	workspaceId: string,
	tx: DBOrTX = db,
): Promise<Date | null> {
	const [row] = await tx
		.select({ seenAt: activitySeen.seenAt })
		.from(activitySeen)
		.where(and(eq(activitySeen.userId, userId), eq(activitySeen.workspaceId, workspaceId)));
	return row?.seenAt ?? null;
}

/** Marks everything up to now as seen by the user. */
export async function markSeen(
	userId: string,
	workspaceId: string,
	tx: DBOrTX = db,
): Promise<Date> {
	const [row] = await tx
		.insert(activitySeen)
		.values({ userId, workspaceId })
		.onConflictDoUpdate({
			target: [activitySeen.userId, activitySeen.workspaceId],
			set: { seenAt: sql`NOW()` },
		})
		.returning({ seenAt: activitySeen.seenAt });
	return row?.seenAt ?? new Date();
}

/** Others' actions after `since` (all when `null`). Capped, since the badge only shows "99+". */
export async function countUnread(
	userId: string,
	workspaceId: string,
	since: Date | null,
	tx: DBOrTX = db,
): Promise<number> {
	const CAP = 100;
	const unread = await tx
		.select({ id: workspaceActivity.id })
		.from(workspaceActivity)
		.where(
			and(
				eq(workspaceActivity.workspaceId, workspaceId),
				sql`${workspaceActivity.actorId} IS DISTINCT FROM ${userId}`,
				since ? gt(workspaceActivity.createdAt, since) : undefined,
			),
		)
		.limit(CAP);
	return unread.length;
}

export type CertificateHistoryItem = {
	id: string;
	type: ActivityType;
	actor: { id: string; name: string } | null;
	reason: string | null;
	createdAt: Date;
};

/** What the team did to one certificate, newest first: its issuing, then every review. */
export async function historyOf(
	target: Pick<typeof certificate.$inferSelect, "id" | "workspaceId" | "issuanceId" | "createdAt">,
	tx: DBOrTX = db,
): Promise<CertificateHistoryItem[]> {
	const actor = { id: user.id, name: user.name };
	const [reviews, [origin]] = await Promise.all([
		tx
			.select({
				id: workspaceActivity.id,
				type: workspaceActivity.type,
				actor,
				reason: workspaceActivity.reason,
				createdAt: workspaceActivity.createdAt,
			})
			.from(workspaceActivity)
			.leftJoin(user, eq(user.id, workspaceActivity.actorId))
			.where(
				and(
					eq(workspaceActivity.workspaceId, target.workspaceId),
					sql`${target.id}::uuid = ANY(${workspaceActivity.certificateIds})`,
				),
			)
			.orderBy(desc(workspaceActivity.createdAt), desc(workspaceActivity.id)),
		target.issuanceId
			? tx
					.select({ requiresApproval: issuance.requiresApproval, actor })
					.from(issuance)
					.leftJoin(user, eq(user.id, issuance.createdById))
					.where(eq(issuance.id, target.issuanceId))
			: [],
	]);
	// from the certificate itself: the feed has one row for the whole issuance, dated by its last batch
	return [
		...reviews,
		{
			id: target.id,
			type: origin?.requiresApproval ? "submitted_for_approval" : "issued",
			actor: origin?.actor ?? null,
			reason: null,
			createdAt: target.createdAt,
		},
	];
}
