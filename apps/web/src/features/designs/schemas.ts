import { z } from "zod";
import { createdRangeSchema } from "@/lib/created-range";
import { PAGE_SIZES } from "@/lib/pagination";
import { designDocumentSchema, designPageSchema } from "@paperstamp/shared/design-document";

export const DESIGN_KINDS = [
	"badge",
	"certificate",
	"transcript",
	"training_record",
	"assessment",
	"letter",
] as const;

export const designKindSchema = z.enum(DESIGN_KINDS);
export type DesignKind = z.infer<typeof designKindSchema>;

export const DESIGN_KIND_LABELS: Record<DesignKind, string> = {
	badge: "Badge",
	certificate: "Certificate",
	transcript: "Transcript",
	training_record: "Training record",
	assessment: "Assessment",
	letter: "Letter",
};

/** A design as listed by `GET /v1/designs` (no document). */
export const designSummarySchema = z.object({
	id: z.string(),
	name: z.string(),
	kind: designKindSchema,
	isPrivate: z.boolean(),
	/** missing if their account was deleted */
	createdById: z.string().nullish(),
	thumbnailUrl: z.string().nullable(),
	page: designPageSchema,
	usedInTemplateCount: z.number(),
	createdAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
	updatedAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});

export type DesignSummary = z.infer<typeof designSummarySchema>;

/** A design with its document, as returned by `GET/POST/PATCH /v1/designs`. */
export const designSchema = designSummarySchema.extend({ document: designDocumentSchema });

export type Design = z.infer<typeof designSchema>;

export const designListSchema = z.object({
	data: z.array(designSummarySchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

export type DesignList = z.infer<typeof designListSchema>;

export const DESIGN_SORTS = ["-createdAt", "createdAt", "name", "-name"] as const;
export type DesignSort = (typeof DESIGN_SORTS)[number];

export const DESIGN_SORT_LABELS: Record<DesignSort, string> = {
	"-createdAt": "Newest Created",
	createdAt: "Oldest Created",
	name: "Name A–Z",
	"-name": "Name Z–A",
};

/**
 * `/designs` URL search params. Every field is optional (defaults are applied in
 * `resolveDesignListSearch`) and an invalid value is dropped instead of failing the page.
 */
export const designListSearchSchema = z.object({
	page: z.number().int().min(1).optional().catch(undefined),
	pageSize: z
		.number()
		.refine((value) => PAGE_SIZES.some((size) => size === value))
		.optional()
		.catch(undefined),
	sort: z.enum(DESIGN_SORTS).optional().catch(undefined),
	search: z.string().trim().min(1).max(200).optional().catch(undefined),
	kind: z.array(designKindSchema).min(1).optional().catch(undefined),
	kindNot: z.array(designKindSchema).min(1).optional().catch(undefined),
	created: createdRangeSchema.optional().catch(undefined),
	createdNot: createdRangeSchema.optional().catch(undefined),
	usedInTemplate: z.boolean().optional().catch(undefined),
});

export type DesignListSearch = z.infer<typeof designListSearchSchema>;
