import { and, desc, eq, ilike, isNull, ne, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { design, issuance, workspace, workspaceAsset } from "@/drizzle/schema";
import type { DBOrTX } from "@/libs/types/db-types";

export type AssetRow = typeof workspaceAsset.$inferSelect;
export type AssetInsert = typeof workspaceAsset.$inferInsert;

export async function insert(data: AssetInsert, tx: DBOrTX = db): Promise<AssetRow> {
	const [row] = await tx.insert(workspaceAsset).values(data).returning();
	if (!row) throw new Error("Asset insert returned no row");
	return row;
}

/**
 * The workspace's asset, archived or not (designs may still use an archived one); `null` if it
 * doesn't exist or belongs to another workspace.
 */
export async function findById(
	id: string,
	workspaceId: string,
	tx: DBOrTX = db,
): Promise<AssetRow | null> {
	const [row] = await tx
		.select()
		.from(workspaceAsset)
		.where(and(eq(workspaceAsset.id, id), eq(workspaceAsset.workspaceId, workspaceId)));
	return row ?? null;
}

/** A page of the workspace's uploads that aren't archived, newest first, and how many there are. */
export async function findRecent(
	workspaceId: string,
	{ limit, offset }: { limit: number; offset: number },
	tx: DBOrTX = db,
): Promise<{ data: AssetRow[]; total: number }> {
	const where = and(eq(workspaceAsset.workspaceId, workspaceId), isNull(workspaceAsset.archivedAt));
	const [data, [count]] = await Promise.all([
		tx
			.select()
			.from(workspaceAsset)
			.where(where)
			.orderBy(desc(workspaceAsset.createdAt), desc(workspaceAsset.id))
			.limit(limit)
			.offset(offset),
		tx.select({ total: sql<number>`COUNT(*)::int` }).from(workspaceAsset).where(where),
	]);
	return { data, total: Number(count?.total ?? 0) };
}

/** Removes an upload from the workspace's list; `false` if there's no such upload (or it's already removed). */
export async function archive(id: string, workspaceId: string, tx: DBOrTX = db): Promise<boolean> {
	const rows = await tx
		.update(workspaceAsset)
		.set({ archivedAt: sql`NOW()` })
		.where(
			and(
				eq(workspaceAsset.id, id),
				eq(workspaceAsset.workspaceId, workspaceId),
				isNull(workspaceAsset.archivedAt),
			),
		)
		.returning({ id: workspaceAsset.id });
	return rows.length > 0;
}

/**
 * Whether a design (deleted ones too: their certificates may still draw it), issued certificates
 * or the workspace's logo use the upload. `exceptDesignId`: a design to leave out.
 */
export async function isInUse(
	id: string,
	workspaceId: string,
	exceptDesignId: string | undefined,
	tx: DBOrTX = db,
): Promise<boolean> {
	const reference = `%"asset:${id}"%`;
	const [designs, issuances, logos] = await Promise.all([
		tx
			.select({ id: design.id })
			.from(design)
			.where(
				and(
					eq(design.workspaceId, workspaceId),
					ilike(sql`${design.document}::text`, reference),
					exceptDesignId ? ne(design.id, exceptDesignId) : undefined,
				),
			)
			.limit(1),
		tx
			.select({ id: issuance.id })
			.from(issuance)
			.where(
				and(
					eq(issuance.workspaceId, workspaceId),
					ilike(sql`${issuance.designSnapshot}::text`, reference),
				),
			)
			.limit(1),
		tx
			.select({ id: workspace.id })
			.from(workspace)
			.where(and(eq(workspace.id, workspaceId), eq(workspace.logoAssetId, id))),
	]);
	return designs.length + issuances.length + logos.length > 0;
}

/** Deletes the upload's record for good; its file is deleted separately. */
export async function remove(id: string, workspaceId: string, tx: DBOrTX = db): Promise<void> {
	await tx
		.delete(workspaceAsset)
		.where(and(eq(workspaceAsset.id, id), eq(workspaceAsset.workspaceId, workspaceId)));
}
