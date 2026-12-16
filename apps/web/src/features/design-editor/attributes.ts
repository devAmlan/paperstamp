import { CalendarIcon, type LucideIcon, MailIcon, TypeIcon } from "lucide-react";
import type { Workspace } from "@/lib/session";
import { RECIPIENT_NAME } from "@paperstamp/shared/design-document";

/** the workspace issuing the certificates */
export type Issuer = Pick<Workspace, "name" | "supportEmail">;

/** a dynamic value a design can show; the placeholder is the text written on the canvas */
export type Attribute = {
	placeholder: string;
	label: string;
	group: AttributeGroup;
	type: "text" | "date" | "email";
	/** extra help shown next to the label */
	info?: string;
	/** "certificate" values differ per issued certificate; "fixed" ones come from settings */
	scope: "certificate" | "fixed";
	/** value used in the preview */
	sample: (issuer: Issuer) => string;
};

export const ATTRIBUTE_TYPE_ICON: Record<Attribute["type"], LucideIcon> = {
	text: TypeIcon,
	date: CalendarIcon,
	email: MailIcon,
};

export const ATTRIBUTE_GROUPS = ["Recipient", "Certificate", "Issuer", "Certificate Template", "Custom"] as const;
export type AttributeGroup = (typeof ATTRIBUTE_GROUPS)[number];

const DATE_INFO =
	"Printed in the date format chosen at the top of the Attributes panel.";

const CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const CODE_LENGTH = 16;

/** sample in the issued format: 16 random alphanumeric characters */
function certificateCode(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
	return Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function isoDate(date: Date): string {
	return date.toISOString().slice(0, 10);
}

function inOneYear(): Date {
	const date = new Date();
	date.setFullYear(date.getFullYear() + 1);
	return date;
}

// a design isn't tied to one certificate template, so those values stay samples
export const BUILT_IN_ATTRIBUTES: readonly Attribute[] = [
	{
		placeholder: RECIPIENT_NAME,
		label: "Recipient Name",
		group: "Recipient",
		type: "text",
		scope: "certificate",
		sample: () => "Johnathan Alexander",
	},
	{
		placeholder: "[certificate.uuid]",
		label: "Certificate UUID",
		group: "Certificate",
		type: "text",
		info: "Certificate UUID will be auto-generated as a 16-character alphanumeric code.",
		scope: "certificate",
		sample: () => certificateCode(),
	},
	{
		placeholder: "[certificate.expires_on]",
		label: "Expiry Date",
		group: "Certificate",
		type: "date",
		info: DATE_INFO,
		scope: "certificate",
		sample: () => isoDate(inOneYear()),
	},
	{
		placeholder: "[certificate.issued_on]",
		label: "Issue Date",
		group: "Certificate",
		type: "date",
		info: DATE_INFO,
		scope: "certificate",
		sample: () => isoDate(new Date()),
	},
	{
		placeholder: "[issuer.name]",
		label: "Issuer Name",
		group: "Issuer",
		type: "text",
		scope: "fixed",
		sample: (issuer) => issuer.name,
	},
	{
		placeholder: "[issuer.support_email]",
		label: "Issuer Support Email",
		group: "Issuer",
		type: "email",
		scope: "fixed",
		sample: (issuer) => issuer.supportEmail ?? "",
	},
	{
		placeholder: "[certificate_template.name]",
		label: "Certificate Template Name",
		group: "Certificate Template",
		type: "text",
		scope: "fixed",
		sample: () => "Sample Course",
	},
	{
		placeholder: "[certificate_template.description]",
		label: "Certificate Template Description",
		group: "Certificate Template",
		type: "text",
		scope: "fixed",
		sample: () => "A short description of the course.",
	},
];

/** preview value of a custom attribute */
export function customSample(type: Attribute["type"], label: string): string {
	switch (type) {
		case "text":
			return label;
		case "date":
			return isoDate(new Date());
		case "email":
			return "name@example.com";
		default: {
			const unreachable: never = type;
			return unreachable;
		}
	}
}

/** "Course Level" → "[custom.course_level]" */
export function customAttribute(label: string, type: Attribute["type"]): Attribute {
	const key = label
		.trim()
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "_")
		.replace(/^_|_$/g, "");
	return {
		placeholder: `[custom.${key}]`,
		label: label.trim(),
		group: "Custom",
		type,
		scope: "certificate",
		sample: () => customSample(type, label.trim()),
	};
}
