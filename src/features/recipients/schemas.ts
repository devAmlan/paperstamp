import { z } from "zod";
import { createdRangeSchema } from "@/lib/created-range";
import { PAGE_SIZES } from "@/lib/pagination";

const dateTime = z.iso.datetime({ offset: true }).transform((value) => new Date(value));

export const recipientSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.string(),
	certificateCount: z.number().int(),
	lastCertifiedAt: dateTime.nullable(),
	createdAt: dateTime,
});
export type Recipient = z.infer<typeof recipientSchema>;

export const recipientDetailSchema = recipientSchema.extend({ issuerPortalUrl: z.string().nullable() });

const paginationSchema = z.object({ limit: z.number(), offset: z.number(), total: z.number() });

export const recipientListSchema = z.object({ data: z.array(recipientSchema), pagination: paginationSchema });

export const activitySchema = z.object({
	id: z.string(),
	type: z.enum(["downloaded"]),
	format: z.string().nullable(),
	occurredAt: dateTime,
	certificate: z.object({ id: z.string(), code: z.string(), name: z.string(), certificateTemplateName: z.string() }),
});
export type RecipientActivity = z.infer<typeof activitySchema>;

export const activityListSchema = z.object({ data: z.array(activitySchema), pagination: paginationSchema });

export const RECIPIENT_SORTS = ["-createdAt", "createdAt", "-lastCertifiedAt", "lastCertifiedAt", "name", "-name"] as const;
export type RecipientSort = (typeof RECIPIENT_SORTS)[number];

export const RECIPIENT_SORT_LABELS: Record<RecipientSort, string> = {
	"-createdAt": "Newest Added",
	createdAt: "Oldest Added",
	"-lastCertifiedAt": "Recently Certified",
	lastCertifiedAt: "Least Recently Certified",
	name: "Name A–Z",
	"-name": "Name Z–A",
};

/** `/recipients` URL search params; invalid values are dropped instead of failing the page. */
export const recipientListSearchSchema = z.object({
	page: z.number().int().min(1).optional().catch(undefined),
	pageSize: z
		.number()
		.refine((value) => PAGE_SIZES.some((size) => size === value))
		.optional()
		.catch(undefined),
	sort: z.enum(RECIPIENT_SORTS).optional().catch(undefined),
	search: z.string().trim().min(1).max(200).optional().catch(undefined),
	templateId: z.array(z.uuid()).min(1).optional().catch(undefined),
	templateIdNot: z.array(z.uuid()).min(1).optional().catch(undefined),
	created: createdRangeSchema.optional().catch(undefined),
	createdNot: createdRangeSchema.optional().catch(undefined),
});
export type RecipientListSearch = z.infer<typeof recipientListSearchSchema>;
