import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { hexColorSchema } from "@/lib/color";

export const publicCertificateSchema = z.object({
	code: z.string(),
	recipientName: z.string(),
	issuerName: z.string(),
	issuerLogoUrl: z.string().nullable().default(null),
	/** none = the app's own colour */
	brandColor: hexColorSchema.nullable().default(null),
	certificateTemplateName: z.string(),
	certificateTemplateDescription: z.string().nullable(),
	issuerEmail: z.string().nullable().default(null),
	type: z.string().nullable().default(null),
	level: z.string().nullable().default(null),
	format: z.string().nullable().default(null),
	duration: z.object({ value: z.number(), unit: z.string() }).nullable().default(null),
	skills: z.string().array().default([]),
	issueDate: z.iso.date(),
	expirationDate: z.iso.date().nullable(),
	status: z.enum(["valid", "expired"]),
	imageUrl: z.string(),
});
export type PublicCertificate = z.infer<typeof publicCertificateSchema>;

/** A certificate as anyone with its code sees it (no sign-in). */
export function publicCertificateQueryOptions(code: string) {
	return queryOptions({
		queryKey: ["public-certificate", code.toUpperCase()],
		queryFn: () =>
			apiFetch(`/v1/public/certificates/${encodeURIComponent(code)}`, { schema: publicCertificateSchema }),
		// a 404 is an answer, not a transient failure
		retry: false,
	});
}

export function publicDownloadPath(code: string, format: "pdf" | "png"): string {
	return `/v1/public/certificates/${encodeURIComponent(code)}/download?format=${format}`;
}

export type ShareChannel = "linkedin" | "linkedin_profile" | "x" | "facebook" | "link";

/** Tells the issuer's analytics about a view or share. Never bothers the visitor if it fails. */
export function recordCertificateEvent(
	code: string,
	event: { type: "viewed" } | { type: "shared"; channel: ShareChannel },
): void {
	apiFetch(`/v1/public/certificates/${encodeURIComponent(code)}/events`, { method: "POST", body: event }).catch(
		(e: unknown) => console.warn("Couldn't record the certificate event", e),
	);
}

/** LinkedIn's "Add licence or certification" form, filled in. */
export function linkedInProfileUrl(certificate: PublicCertificate, pageUrl: string): string {
	const [issueYear, issueMonth] = certificate.issueDate.split("-").map(Number);
	const query = new URLSearchParams({
		startTask: "CERTIFICATION_NAME",
		name: certificate.certificateTemplateName,
		organizationName: certificate.issuerName,
		issueYear: String(issueYear),
		issueMonth: String(issueMonth),
		certUrl: pageUrl,
		certId: certificate.code,
	});
	if (certificate.expirationDate) {
		const [year, month] = certificate.expirationDate.split("-").map(Number);
		query.set("expirationYear", String(year));
		query.set("expirationMonth", String(month));
	}
	return `https://www.linkedin.com/profile/add?${query}`;
}
