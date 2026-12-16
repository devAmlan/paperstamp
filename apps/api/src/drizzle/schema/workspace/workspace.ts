import { sql } from "drizzle-orm";
import {
	type AnyPgColumn,
	boolean,
	pgEnum,
	pgTable,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";
import { workspaceAsset } from "../asset/workspace-asset";

export const workspacePlan = pgEnum("workspace_plan", ["starter", "pro", "business"]);

export const workspace = pgTable("workspace", {
	id: uuid("id").primaryKey().defaultRandom(),
	name: text("name").notNull(),
	plan: workspacePlan("plan").default("starter").notNull(),
	supportEmail: text("support_email"),
	/** issuer logo; the return type breaks the workspace ↔ workspace_asset type cycle */
	logoAssetId: uuid("logo_asset_id").references((): AnyPgColumn => workspaceAsset.id, {
		onDelete: "set null",
	}),
	/** `#RRGGBB`; null = the app's default */
	brandColor: text("brand_color"),
	createdAt: timestamp("created_at", { withTimezone: true }).default(sql`NOW()`).notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true }).default(sql`NOW()`).notNull(),
	isArchived: boolean("is_archived").default(false).notNull(),
});
