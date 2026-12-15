import { z } from "zod";
import { PAGE_SIZES } from "@/lib/pagination";

export const certificateInfoSchema = z.object({
	name: z.string().trim().min(1, "Name is required"),
	email: z.email("Enter a valid email"),
	issueDate: z.iso.date("Enter a valid date"),
	expirationDate: z.union([z.iso.date("Enter a valid date"), z.literal("")]),
});

export type CertificateInfoValues = z.infer<typeof certificateInfoSchema>;

// ---------- issuance ----------

export const issuanceColumnSchema = z.object({
	id: z.string(),
	title: z.string(),
	/** mapped attribute; null = skipped */
	attribute: z.string().nullable(),
	isRequired: z.boolean(),
});
export type IssuanceColumn = z.infer<typeof issuanceColumnSchema>;

export const starterColumnsSchema = z.object({
	columns: z.array(z.object({ title: z.string(), attribute: z.string(), isRequired: z.boolean() })),
});

export const issuanceAttributeSchema = z.object({
	placeholder: z.string(),
	label: z.string(),
	type: z.enum(["text", "date", "email"]),
	isRequired: z.boolean(),
});
export type IssuanceAttribute = z.infer<typeof issuanceAttributeSchema>;

export const issuanceSchema = z.object({
	id: z.string(),
	certificateTemplateId: z.string(),
	designId: z.string(),
	method: z.enum(["manual", "spreadsheet"]),
	status: z.enum(["draft", "scheduled", "issuing", "completed", "failed"]),
	/** issued by an admin or member: its certificates wait for an owner's approval */
	requiresApproval: z.boolean(),
	columns: z.array(issuanceColumnSchema),
	availableAttributes: z.array(issuanceAttributeSchema),
	rowCount: z.number(),
	validRowCount: z.number(),
	createdAt: z.string(),
});
export type Issuance = z.infer<typeof issuanceSchema>;

export const issuanceRowSchema = z.object({
	id: z.string(),
	/** cell values keyed by column id */
	values: z.record(z.string(), z.string()),
	errors: z.array(z.object({ attribute: z.string(), message: z.string() })),
	isValid: z.boolean(),
});
export type IssuanceRow = z.infer<typeof issuanceRowSchema>;

export const issuanceRowListSchema = z.object({
	data: z.array(issuanceRowSchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

export const createdRowsSchema = z.object({ data: z.array(issuanceRowSchema) });

export const issueResultSchema = z.object({
	jobId: z.string(),
	status: z.literal("queued"),
	issuableRowCount: z.number(),
	skippedRowCount: z.number(),
	requiresApproval: z.boolean(),
});
export type IssueResult = z.infer<typeof issueResultSchema>;

export const issuanceJobSchema = z.object({
	status: z.enum(["queued", "running", "succeeded", "failed"]),
	total: z.number(),
	processed: z.number(),
	failed: z.number(),
	errors: z.array(z.string()),
});
export type IssuanceJob = z.infer<typeof issuanceJobSchema>;

// ---------- certificates ----------

export const CERTIFICATE_STATUSES = ["draft", "scheduled", "pending_approval", "rejected", "issued", "expired"] as const;
export type CertificateStatusValue = (typeof CERTIFICATE_STATUSES)[number];

export const CERTIFICATE_STATUS_LABELS: Record<CertificateStatusValue, string> = {
	draft: "Draft",
	scheduled: "Scheduled",
	pending_approval: "Pending approval",
	rejected: "Rejected",
	issued: "Issued",
	expired: "Expired",
};

const dateSchema = z.iso.date();

export const certificateSchema = z.object({
	id: z.string(),
	code: z.string(),
	recipient: z.object({ id: z.string(), name: z.string(), email: z.string() }),
	name: z.string(),
	certificateTemplate: z.object({ id: z.string(), name: z.string() }),
	designId: z.string(),
	attributes: z.record(z.string(), z.string()),
	status: z.enum(CERTIFICATE_STATUSES),
	engagement: z.object({
		isEmailed: z.boolean(),
		isViewed: z.boolean(),
		isShared: z.boolean(),
		isAddedToProfile: z.boolean(),
	}),
	email: z.object({ status: z.enum(["not_sent", "sent", "bounced"]), isOpened: z.boolean() }),
	issueDate: dateSchema,
	expirationDate: dateSchema.nullable(),
	scheduledAt: z.string().nullable(),
	review: z.object({ reviewedAt: z.string().nullable(), rejectionReason: z.string().nullable() }),
	/** who issued it; null for drafts */
	createdById: z.string().nullable(),
	verificationUrl: z.string(),
	createdAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
	updatedAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});
export type Certificate = z.infer<typeof certificateSchema>;

/**
 * A row of the certificate list: a certificate, or a recipient of an unfinished draft issuance
 * (`status: "draft"`, `issuanceId` to continue it, no recipient id or issue date yet).
 */
export const certificateListItemSchema = certificateSchema.extend({
	recipient: z.object({ id: z.string().nullable(), name: z.string(), email: z.string() }),
	issueDate: dateSchema.nullable(),
	issuanceId: z.string().nullable(),
});
export type CertificateListItem = z.infer<typeof certificateListItemSchema>;

export const certificateListSchema = z.object({
	data: z.array(certificateListItemSchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

// ---------- All Certificates URL state ----------

export const CERTIFICATE_SORTS = ["-createdAt", "createdAt", "-issueDate", "issueDate", "name", "-name"] as const;
export type CertificateSort = (typeof CERTIFICATE_SORTS)[number];

export const CERTIFICATE_SORT_LABELS: Record<CertificateSort, string> = {
	"-createdAt": "Newest Created",
	createdAt: "Oldest Created",
	"-issueDate": "Newest Issued",
	issueDate: "Oldest Issued",
	name: "Name A–Z",
	"-name": "Name Z–A",
};

/** `/certificates` URL search params; invalid values are dropped instead of failing the page. */
const attributeFilterSchema = z
	.record(z.string().regex(/^\[custom\.[a-z0-9_]+\]$/), z.array(z.string().max(200)).min(1).max(50))
	.refine((filters) => Object.keys(filters).length > 0);

/** A custom attribute (from designs, e.g. College) and its values across the workspace's certificates. */
export const certificateAttributeSchema = z.object({
	placeholder: z.string(),
	label: z.string(),
	type: z.enum(["text", "date", "email"]),
	values: z.array(z.string()),
});
export type CertificateAttribute = z.infer<typeof certificateAttributeSchema>;
export const certificateAttributesSchema = z.object({ data: z.array(certificateAttributeSchema) });

export const certificateListSearchSchema = z.object({
	page: z.number().int().min(1).optional().catch(undefined),
	pageSize: z
		.number()
		.refine((value) => PAGE_SIZES.some((size) => size === value))
		.optional()
		.catch(undefined),
	sort: z.enum(CERTIFICATE_SORTS).optional().catch(undefined),
	search: z.string().trim().min(1).max(200).optional().catch(undefined),
	templateId: z.array(z.uuid()).min(1).optional().catch(undefined),
	templateIdNot: z.array(z.uuid()).min(1).optional().catch(undefined),
	status: z.array(z.enum(CERTIFICATE_STATUSES)).min(1).optional().catch(undefined),
	statusNot: z.array(z.enum(CERTIFICATE_STATUSES)).min(1).optional().catch(undefined),
	issueDateFrom: z.iso.date().optional().catch(undefined),
	issueDateTo: z.iso.date().optional().catch(undefined),
	/** custom attribute placeholder → values, e.g. `{ "[custom.college]": ["SRM University"] }` */
	attribute: attributeFilterSchema.optional().catch(undefined),
	attributeNot: attributeFilterSchema.optional().catch(undefined),
});
export type CertificateListSearch = z.infer<typeof certificateListSearchSchema>;
