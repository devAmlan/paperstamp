import { z } from "zod";
import { DATE_FORMATS, DEFAULT_DATE_FORMAT } from "./date-format.js";

/**
 * The design document as the API stores it (`schemaVersion` 1). Shared by the designs list/API
 * layer and the design editor; no React and no server-only imports.
 */

export const designPageSchema = z.object({
	size: z.enum(["a4", "letter"]),
	orientation: z.enum(["landscape", "portrait"]),
});

export type DesignPage = z.infer<typeof designPageSchema>;
export type Orientation = DesignPage["orientation"];

const elementBase = {
	id: z.string(),
	x: z.number(),
	y: z.number(),
	width: z.number(),
	rotation: z.number(),
	isLocked: z.boolean(),
	/** elements with the same one move together in the editor */
	groupId: z.string().optional(),
};

const imageElementSchema = z.object({
	...elementBase,
	kind: z.literal("image"),
	/** upload id or element-catalog asset id; the editor resolves it to an image source */
	assetId: z.string(),
	name: z.string(),
	height: z.number(),
	/** built-in artwork: original colour → replacement */
	colors: z.record(z.string(), z.string()).optional(),
	/** `cover`: fill the box, cropping what sticks out; otherwise stretched to it */
	fit: z.literal("cover").optional(),
});

const textElementSchema = z.object({
	...elementBase,
	kind: z.literal("text"),
	text: z.string(),
	fontSize: z.number(),
	fontWeight: z.number(),
	fontFamily: z.union([
		z.enum(["sans", "serif", "script"]),
		z.templateLiteral(["google:", z.string()]),
	]),
	isUppercase: z.boolean(),
	isItalic: z.boolean(),
	isUnderlined: z.boolean().optional(),
	letterSpacing: z.number(),
	lineHeight: z.number().optional(),
	textAlign: z.enum(["left", "center", "right"]).optional(),
	color: z.string(),
});

const qrElementSchema = z.object({
	...elementBase,
	kind: z.literal("qr"),
	source: z.enum(["verification", "custom"]),
	value: z.string(),
	color: z.string(),
});

export const designElementSchema = z.discriminatedUnion("kind", [
	imageElementSchema,
	textElementSchema,
	qrElementSchema,
]);

export type DesignElement = z.infer<typeof designElementSchema>;

export const designCustomAttributeSchema = z.object({
	placeholder: z.string(),
	label: z.string(),
	group: z.literal("custom"),
	type: z.enum(["text", "date", "email"]),
	scope: z.enum(["certificate", "fixed"]),
	dateFormat: z.string().nullable(),
	isCustom: z.literal(true),
});

export type DesignCustomAttribute = z.infer<typeof designCustomAttributeSchema>;

export const designDocumentSchema = z.object({
	schemaVersion: z.literal(1),
	page: designPageSchema,
	/** how every date on the certificate is printed; older designs have none */
	dateFormat: z.enum(DATE_FORMATS).default(DEFAULT_DATE_FORMAT),
	customAttributes: z.array(designCustomAttributeSchema),
	elements: z.array(designElementSchema),
});

export type DesignDocument = z.infer<typeof designDocumentSchema>;

/** every design must show who the certificate is for */
export const RECIPIENT_NAME = "[recipient.name]";

export function hasRecipientName(elements: readonly { kind: string; text?: string }[]): boolean {
	return elements.some((e) => e.kind === "text" && e.text?.includes(RECIPIENT_NAME));
}
