ALTER TABLE "workspace" ADD COLUMN "logo_asset_id" uuid;--> statement-breakpoint
ALTER TABLE "workspace" ADD COLUMN "brand_color" text;--> statement-breakpoint
ALTER TABLE "workspace" ADD CONSTRAINT "workspace_logo_asset_id_workspace_asset_id_fk" FOREIGN KEY ("logo_asset_id") REFERENCES "public"."workspace_asset"("id") ON DELETE set null ON UPDATE no action;