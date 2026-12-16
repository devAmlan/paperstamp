import { z } from "zod";
import { createdRangeSchema } from "@/lib/created-range";
import { PAGE_SIZES } from "@/lib/pagination";

// values must match the API (`GET /v1/certificate-templates/options` gives the labels)
export const TEMPLATE_TYPES = [
	"achievement",
	"event",
	"certification",
	"conference",
	"course",
	"membership",
	"license",
	"program",
] as const;
export const TEMPLATE_LEVELS = ["introductory", "foundational", "intermediate", "advanced", "professional"] as const;
export const TEMPLATE_FORMATS = ["online", "offline", "hybrid"] as const;
export const DURATION_UNITS = ["minutes", "hours", "days", "weeks", "months", "years"] as const;

/** matches the API's limits */
const MAX_NAME_LENGTH = 120;
const MAX_DESCRIPTION_LENGTH = 2000;
const MAX_SKILLS = 30;
const MAX_SKILL_LENGTH = 50;
const MAX_DESIGNS = 20;

// ---------- API responses ----------

const optionSchema = z.object({ value: z.string(), label: z.string() });
export type TemplateOption = z.infer<typeof optionSchema>;

export const templateOptionsSchema = z.object({
	types: z.array(optionSchema),
	levels: z.array(optionSchema),
	formats: z.array(optionSchema),
	durationUnits: z.array(optionSchema),
});
export type TemplateOptions = z.infer<typeof templateOptionsSchema>;

export const certificateTemplateSchema = z.object({
	id: z.string(),
	name: z.string(),
	description: z.string().nullable(),
	type: z.enum(TEMPLATE_TYPES).nullable(),
	level: z.enum(TEMPLATE_LEVELS).nullable(),
	format: z.enum(TEMPLATE_FORMATS).nullable(),
	duration: z.object({ value: z.number(), unit: z.enum(DURATION_UNITS) }).nullable(),
	skills: z.array(z.string()),
	designIds: z.array(z.string()),
	designs: z.array(z.object({ id: z.string(), name: z.string(), thumbnailUrl: z.string().nullable() })),
	issuedCount: z.number(),
	createdAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
	updatedAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});
export type CertificateTemplate = z.infer<typeof certificateTemplateSchema>;

export const certificateTemplateListSchema = z.object({
	data: z.array(certificateTemplateSchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

// ---------- form ----------

export const templateFormSchema = z
	.object({
		name: z.string().trim().min(1, "Name is required").max(MAX_NAME_LENGTH, `Use at most ${MAX_NAME_LENGTH} characters`),
		designs: z
			.array(z.string())
			.min(1, "Attach at least one design")
			.max(MAX_DESIGNS, `Attach at most ${MAX_DESIGNS} designs`),
		type: z.enum(TEMPLATE_TYPES).optional(),
		level: z.enum(TEMPLATE_LEVELS).optional(),
		format: z.enum(TEMPLATE_FORMATS).optional(),
		durationValue: z.number({ error: "Enter a number" }).min(0, "Can't be negative").optional(),
		durationUnit: z.enum(DURATION_UNITS).optional(),
		description: z.string().max(MAX_DESCRIPTION_LENGTH, `Use at most ${MAX_DESCRIPTION_LENGTH} characters`),
		skills: z
			.array(z.string().max(MAX_SKILL_LENGTH, `Skills can be at most ${MAX_SKILL_LENGTH} characters`))
			.max(MAX_SKILLS, `Add at most ${MAX_SKILLS} skills`),
	})
	.refine((v) => (v.durationValue === undefined) === (v.durationUnit === undefined), {
		message: "Enter both a duration and a time frame, or neither",
		path: ["durationUnit"],
	});

export type TemplateFormValues = z.infer<typeof templateFormSchema>;

/** Body for create/update. Optional fields are sent as `null` to clear them on update. */
export function toTemplateBody(values: TemplateFormValues) {
	return {
		name: values.name.trim(),
		designIds: values.designs,
		type: values.type ?? null,
		level: values.level ?? null,
		format: values.format ?? null,
		duration:
			values.durationValue !== undefined && values.durationUnit !== undefined
				? { value: values.durationValue, unit: values.durationUnit }
				: null,
		description: values.description.trim() || null,
		skills: values.skills,
	};
}

export type TemplateBody = ReturnType<typeof toTemplateBody>;

export function toFormValues(template: CertificateTemplate | undefined): TemplateFormValues {
	return {
		name: template?.name ?? "",
		designs: template?.designIds ?? [],
		type: template?.type ?? undefined,
		level: template?.level ?? undefined,
		format: template?.format ?? undefined,
		durationValue: template?.duration?.value,
		durationUnit: template?.duration?.unit,
		description: template?.description ?? "",
		skills: template?.skills ?? [],
	};
}

// ---------- list URL state ----------

export const TEMPLATE_SORTS = ["-createdAt", "createdAt", "name", "-name"] as const;
export type TemplateSort = (typeof TEMPLATE_SORTS)[number];

export const TEMPLATE_SORT_LABELS: Record<TemplateSort, string> = {
	"-createdAt": "Newest Created",
	createdAt: "Oldest Created",
	name: "Name A–Z",
	"-name": "Name Z–A",
};

/** `/certificate-templates` URL search params; invalid values are dropped instead of failing the page. */
export const templateListSearchSchema = z.object({
	page: z.number().int().min(1).optional().catch(undefined),
	pageSize: z
		.number()
		.refine((value) => PAGE_SIZES.some((size) => size === value))
		.optional()
		.catch(undefined),
	sort: z.enum(TEMPLATE_SORTS).optional().catch(undefined),
	search: z.string().trim().min(1).max(200).optional().catch(undefined),
	created: createdRangeSchema.optional().catch(undefined),
	createdNot: createdRangeSchema.optional().catch(undefined),
	designId: z.array(z.uuid()).min(1).optional().catch(undefined),
	designIdNot: z.array(z.uuid()).min(1).optional().catch(undefined),
});

export type TemplateListSearch = z.infer<typeof templateListSearchSchema>;
