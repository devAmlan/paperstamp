import type { TextSpec } from "@/features/design-editor/editor-store";

/** design colours are template data, so they stay fixed in dark mode */
export const TEXT_COLOR = "#242424";

type TextDefaults = Omit<TextSpec, "text" | "offsetY">;

const BODY: TextDefaults = {
	width: 360,
	fontSize: 20,
	fontWeight: 400,
	fontFamily: "sans",
	isUppercase: false,
	isItalic: false,
	letterSpacing: 0,
	color: TEXT_COLOR,
};

function text(value: string, overrides: Partial<TextSpec> = {}): TextSpec {
	return { ...BODY, text: value, offsetY: 0, ...overrides };
}

export const PLAIN_TEXT: TextSpec = text("Your text here");

/** an attribute placed on the page shows its placeholder until issued */
export function attributeText(placeholder: string): TextSpec {
	return text(placeholder);
}

export const TEXT_STYLES = [
	{ id: "heading", label: "Add heading", spec: text("Heading", { width: 560, fontSize: 56, fontWeight: 700 }) },
	{
		id: "subheading",
		label: "Add subheading",
		spec: text("Subheading", { width: 480, fontSize: 36, fontWeight: 600 }),
	},
	{
		id: "elegant",
		label: "Add elegant title",
		spec: text("Elegant title", { width: 560, fontSize: 48, fontWeight: 600, fontFamily: "serif" }),
	},
	{
		id: "handwriting",
		label: "Add handwriting",
		spec: text("Handwriting", { width: 480, fontSize: 48, fontFamily: "script" }),
	},
	{ id: "normal", label: "Add normal text", spec: text("Normal text") },
	{
		id: "caption",
		label: "Add caption",
		spec: text("Caption", { fontSize: 14, fontWeight: 500, isUppercase: true, letterSpacing: 3 }),
	},
] as const;

export type TextCombination = { id: string; label: string; specs: readonly TextSpec[] };

function signature(name: string, role: string, offsetX: number): TextSpec[] {
	return [
		text("Signature", { width: 260, fontSize: 40, fontFamily: "script", offsetX, offsetY: -36 }),
		text(name, { width: 260, fontSize: 20, fontWeight: 600, offsetX, offsetY: 8 }),
		text(role, { width: 260, fontSize: 16, offsetX, offsetY: 38 }),
	];
}

export const TEXT_COMBINATIONS: readonly TextCombination[] = [
	{
		id: "certificate-of-achievement",
		label: "Certificate of achievement title",
		specs: [
			text("Certificate", {
				width: 640,
				fontSize: 64,
				fontWeight: 700,
				isUppercase: true,
				letterSpacing: 2,
				offsetY: -20,
			}),
			text("of achievement", {
				width: 640,
				fontSize: 18,
				fontWeight: 500,
				isUppercase: true,
				letterSpacing: 4,
				offsetY: 32,
			}),
		],
	},
	{
		id: "certificate-of-completion",
		label: "Certificate of completion with recipient name",
		specs: [
			text("Certificate of completion", {
				width: 720,
				fontSize: 44,
				fontWeight: 700,
				isUppercase: true,
				offsetY: -56,
			}),
			text("This is to proudly certify that", { width: 480, fontSize: 16, offsetY: 0 }),
			text("[recipient.name]", { width: 480, fontSize: 32, offsetY: 48 }),
		],
	},
	{
		id: "signature",
		label: "Signature with name and role",
		specs: [
			text("Signature", { width: 320, fontSize: 48, fontFamily: "script", offsetY: -48 }),
			text("Name Surname", { width: 320, fontSize: 22, fontWeight: 700, offsetY: 8 }),
			text("Program Mentor", { width: 320, fontSize: 16, offsetY: 40 }),
		],
	},
	{
		id: "issue-date",
		label: "Issue date",
		specs: [
			text("[certificate.issued_on]", { width: 320, fontSize: 22, fontWeight: 700, offsetY: -16 }),
			text("Issue Date", { width: 320, fontSize: 18, offsetY: 24 }),
		],
	},
	{
		id: "certificate-of-appreciation",
		label: "Certificate of appreciation title",
		specs: [
			text("Certificate", { width: 480, fontSize: 64, fontWeight: 600, fontFamily: "serif", offsetY: -24 }),
			text("of appreciation", { width: 480, fontSize: 36, fontFamily: "script", offsetY: 40 }),
		],
	},
	{
		id: "certificate-of-participation",
		label: "Certificate of participation title",
		specs: [
			text("Certificate of", { width: 480, fontSize: 20, isUppercase: true, letterSpacing: 6, offsetY: -36 }),
			text("Participation", { width: 480, fontSize: 56, fontWeight: 700, fontFamily: "serif", offsetY: 16 }),
		],
	},
	{
		id: "presented-to",
		label: "Presented to, with recipient name",
		specs: [
			text("This certificate is proudly presented to", { width: 480, fontSize: 18, offsetY: -36 }),
			text("[recipient.name]", { width: 480, fontSize: 56, fontFamily: "script", offsetY: 20 }),
		],
	},
	{
		id: "completed",
		label: "For successfully completing, with certificate template name",
		specs: [
			text("for successfully completing", { width: 480, fontSize: 18, offsetY: -24 }),
			text("[certificate_template.name]", { width: 480, fontSize: 28, fontWeight: 700, offsetY: 16 }),
		],
	},
	{
		id: "recognition",
		label: "Recognition paragraph",
		specs: [
			text("In recognition", { width: 400, fontSize: 28, fontWeight: 600, fontFamily: "serif", offsetY: -48 }),
			text("of your outstanding dedication, hard work and valuable contribution to our team.", {
				width: 400,
				fontSize: 18,
				lineHeight: 1.5,
				offsetY: 0,
			}),
		],
	},
	{
		id: "two-signatures",
		label: "Two signatures side by side",
		specs: [
			...signature("Name Surname", "Program Director", -150),
			...signature("Name Surname", "Instructor", 150),
		],
	},
	{
		id: "date-and-signature",
		label: "Issue date and signature side by side",
		specs: [
			text("[certificate.issued_on]", { width: 260, fontSize: 20, fontWeight: 600, offsetX: -150, offsetY: 8 }),
			text("Issue Date", { width: 260, fontSize: 16, offsetX: -150, offsetY: 38 }),
			...signature("Name Surname", "Program Director", 150),
		],
	},
	{
		id: "issue-and-expiry",
		label: "Issue and expiry dates side by side",
		specs: [
			text("Issued on", { width: 260, fontSize: 16, offsetX: -140, offsetY: -16 }),
			text("[certificate.issued_on]", { width: 260, fontSize: 20, fontWeight: 600, offsetX: -140, offsetY: 14 }),
			text("Valid until", { width: 260, fontSize: 16, offsetX: 140, offsetY: -16 }),
			text("[certificate.expires_on]", { width: 260, fontSize: 20, fontWeight: 600, offsetX: 140, offsetY: 14 }),
		],
	},
	{
		id: "certificate-id",
		label: "Certificate ID",
		specs: [
			text("Certificate ID", { width: 320, fontSize: 14, isUppercase: true, letterSpacing: 3, offsetY: -16 }),
			text("[certificate.uuid]", { width: 320, fontSize: 20, fontWeight: 600, offsetY: 14 }),
		],
	},
	{
		id: "issued-by",
		label: "Issued by, with issuer name",
		specs: [
			text("Issued by", { width: 320, fontSize: 16, offsetY: -20 }),
			text("[issuer.name]", { width: 320, fontSize: 28, fontWeight: 600, fontFamily: "serif", offsetY: 14 }),
		],
	},
];
