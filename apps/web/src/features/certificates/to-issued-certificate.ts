import type { IssuedCertificate } from "@/lib/certificate-types";
import type { Certificate, CertificateListItem } from "./schemas";

/** A date-only API value (`YYYY-MM-DD`) as a local-midnight Date, so it displays as that day. */
function localDate(value: string): Date {
	const [year = 0, month = 1, day = 1] = value.split("-").map(Number);
	return new Date(year, month - 1, day);
}

/** The shape the certificate table and detail screens use; engagement is all false until tracking exists. */
export function toIssuedCertificate(certificate: Certificate | CertificateListItem): IssuedCertificate {
	return {
		id: certificate.id,
		code: certificate.code || undefined,
		name: certificate.name,
		recipientEmail: certificate.recipient.email,
		templateName: certificate.certificateTemplate.name,
		createdAt: certificate.issueDate ? localDate(certificate.issueDate) : undefined,
		status: {
			state: certificate.status,
			rejectionReason: certificate.review.rejectionReason,
			...certificate.engagement,
		},
		expiresAt: certificate.expirationDate ? localDate(certificate.expirationDate) : undefined,
		scheduledAt: certificate.scheduledAt ? new Date(certificate.scheduledAt) : undefined,
		createdById: certificate.createdById ?? undefined,
		issuanceId: "issuanceId" in certificate ? (certificate.issuanceId ?? undefined) : undefined,
	};
}
