import { type DateFormat, DEFAULT_DATE_FORMAT, formatDate } from "@paperstamp/shared/date-format";

function publicAppUrl(): string {
	const url = process.env.PUBLIC_APP_URL;
	if (!url) throw new Error("Missing required env var: PUBLIC_APP_URL");
	return url.replace(/\/+$/, "");
}

/** The API's own public base URL (where better-auth and the API are served). */
export function publicApiUrl(): string {
	const url = process.env.BETTER_AUTH_URL;
	if (!url) throw new Error("Missing required env var: BETTER_AUTH_URL");
	return url.replace(/\/+$/, "");
}

/** The public page that verifies a certificate (also encoded in its QR code). */
export function verificationUrl(code: string): string {
	return `${publicAppUrl()}/verify/${code}`;
}

/** The parts of a design document that decide how dates print (older designs have no format). */
export type DateSettings = {
	dateFormat?: DateFormat;
	customAttributes?: { placeholder: string; type: "text" | "date" | "email" }[];
};

export type CertificateContext = {
	document: DateSettings;
	code: string;
	issueDate: string;
	expirationDate: string | null;
	issuer: { name: string; supportEmail: string | null };
	template: { name: string; description: string | null };
	/** per-recipient values keyed by attribute (name, email, custom) */
	values: Readonly<Record<string, string>>;
};

/** Every placeholder's value for one certificate: the row's values plus the built-ins the server fills. */
export function certificatePlaceholders(context: CertificateContext): Record<string, string> {
	const { dateFormat = DEFAULT_DATE_FORMAT, customAttributes = [] } = context.document;
	const customDates = customAttributes
		.filter((a) => a.type === "date" && context.values[a.placeholder] !== undefined)
		.map((a) => [a.placeholder, formatDate(context.values[a.placeholder] ?? "", dateFormat)]);
	return {
		...context.values,
		...Object.fromEntries(customDates),
		"[certificate.uuid]": context.code,
		"[certificate.issued_on]": formatDate(context.issueDate, dateFormat),
		"[certificate.expires_on]": formatDate(context.expirationDate ?? "", dateFormat),
		"[certificate.verification_url]": verificationUrl(context.code),
		"[issuer.name]": context.issuer.name,
		"[issuer.support_email]": context.issuer.supportEmail ?? "",
		"[certificate_template.name]": context.template.name,
		"[certificate_template.description]": context.template.description ?? "",
	};
}
