import { and, desc, eq, gte, lte, type SQL, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import {
	certificate,
	certificateEvent,
	certificateTemplate,
	type SHARE_CHANNELS,
} from "@/drizzle/schema";
import type { DBOrTX } from "@/libs/types/db-types";

export type CertificateEventType = (typeof certificateEvent.$inferSelect)["type"];

export type ShareChannel = (typeof SHARE_CHANNELS)[number];

export type CertificateEventCreateData = {
	workspaceId: string;
	certificateId: string;
	type: CertificateEventType;
	format?: string | null;
	channel?: ShareChannel;
};

export async function create(data: CertificateEventCreateData, tx: DBOrTX = db): Promise<void> {
	await tx.insert(certificateEvent).values(data);
}

/** Only downloads: views and shares can be anyone's, not the recipient's own. */
const isDownload = eq(certificateEvent.type, "downloaded");

/** A recipient's downloads, newest first, with the certificate it happened on. */
export type RecipientActivity = {
	id: string;
	type: "downloaded";
	format: string | null;
	createdAt: Date;
	certificate: { id: string; code: string; name: string; certificateTemplateName: string };
};

export type RecipientActivityFilters = {
	limit: number;
	offset: number;
	from?: Date;
	to?: Date;
};

export async function findForRecipient(
	recipientId: string,
	workspaceId: string,
	filters: RecipientActivityFilters,
	tx: DBOrTX = db,
): Promise<{ data: RecipientActivity[]; total: number }> {
	const conditions: SQL[] = [
		eq(certificateEvent.workspaceId, workspaceId),
		eq(certificate.recipientId, recipientId),
		isDownload,
	];
	if (filters.from) conditions.push(gte(certificateEvent.createdAt, filters.from));
	if (filters.to) conditions.push(lte(certificateEvent.createdAt, filters.to));
	const where = and(...conditions);

	const [rows, [count]] = await Promise.all([
		tx
			.select({
				id: certificateEvent.id,
				format: certificateEvent.format,
				createdAt: certificateEvent.createdAt,
				certificate: {
					id: certificate.id,
					code: certificate.code,
					name: certificate.name,
					certificateTemplateName: certificateTemplate.name,
				},
			})
			.from(certificateEvent)
			.innerJoin(certificate, eq(certificate.id, certificateEvent.certificateId))
			.innerJoin(certificateTemplate, eq(certificateTemplate.id, certificate.certificateTemplateId))
			.where(where)
			.orderBy(desc(certificateEvent.createdAt), desc(certificateEvent.id))
			.limit(filters.limit)
			.offset(filters.offset),
		tx
			.select({ total: sql<number>`COUNT(*)::int` })
			.from(certificateEvent)
			.innerJoin(certificate, eq(certificate.id, certificateEvent.certificateId))
			.where(where),
	]);
	return {
		data: rows.map((row) => ({ ...row, type: "downloaded" })),
		total: Number(count?.total ?? 0),
	};
}

/** Download format or where it was shared; none for views. */
export type EngagementChannel = "pdf" | "png" | ShareChannel;

export type CertificateEngagement = {
	/** how often each thing happened */
	counts: { type: CertificateEventType; channel: EngagementChannel | null; count: number }[];
	/** the latest, newest first */
	events: {
		id: string;
		type: CertificateEventType;
		channel: EngagementChannel | null;
		createdAt: Date;
	}[];
};

/** What happened to a certificate on its public page. */
export async function engagementOf(
	certificateId: string,
	workspaceId: string,
	limit: number,
	tx: DBOrTX = db,
): Promise<CertificateEngagement> {
	const { type, id, createdAt } = certificateEvent;
	const channel = sql<EngagementChannel | null>`COALESCE(${certificateEvent.channel}, ${certificateEvent.format})`;
	const where = and(
		eq(certificateEvent.workspaceId, workspaceId),
		eq(certificateEvent.certificateId, certificateId),
	);
	const count = sql<number>`COUNT(*)::int`;
	const [counts, events] = await Promise.all([
		tx
			.select({ type, channel, count })
			.from(certificateEvent)
			.where(where)
			.groupBy(type, channel)
			.orderBy(desc(count)),
		tx
			.select({ id, type, channel, createdAt })
			.from(certificateEvent)
			.where(where)
			.orderBy(desc(createdAt), desc(id))
			.limit(limit),
	]);
	return { counts, events };
}
