ALTER TYPE "public"."certificate_event_type" ADD VALUE 'viewed';--> statement-breakpoint
ALTER TYPE "public"."certificate_event_type" ADD VALUE 'shared';--> statement-breakpoint
ALTER TABLE "certificate_event" ADD COLUMN "channel" text;