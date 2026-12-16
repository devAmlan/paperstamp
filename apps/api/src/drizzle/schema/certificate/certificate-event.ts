import { sql } from "drizzle-orm";
import { index, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { workspace } from "../workspace/workspace";
import { certificate } from "./certificate";

/** What happens to a certificate on its public page. */
export const certificateEventType = pgEnum("certificate_event_type", [
	"downloaded",
	"viewed",
	"shared",
]);

/** Where a certificate was shared from its public page; `linkedin_profile`: added to a profile. */
export const SHARE_CHANNELS = ["linkedin", "linkedin_profile", "x", "facebook", "link"] as const;

/**
 * Append-only log of what people do with a certificate on its public page, for the dashboard
 * and analytics. Rows are never edited, so there is no `updatedAt` / `isArchived`.
 */
export const certificateEvent = pgTable(
	"certificate_event",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		workspaceId: uuid("workspace_id")
			.notNull()
			.references(() => workspace.id, { onDelete: "cascade" }),
		certificateId: uuid("certificate_id")
			.notNull()
			.references(() => certificate.id, { onDelete: "cascade" }),
		type: certificateEventType("type").notNull(),
		/** `pdf` / `png` for downloads */
		format: text("format"),
		/** where to, for shares */
		channel: text("channel", { enum: SHARE_CHANNELS }),
		createdAt: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`).notNull(),
	},
	(t) => [
		index("certificate_event_workspace_type_created_idx").on(t.workspaceId, t.type, t.createdAt),
		index("certificate_event_certificate_id_idx").on(t.certificateId),
	],
);
