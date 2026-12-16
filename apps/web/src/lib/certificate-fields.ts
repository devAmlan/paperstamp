/** values printed on the certificate; a design preview passes placeholders like "[recipient.name]" */
export type CertificateFields = {
	issuerName: string;
	recipientName: string;
	groupName: string;
	year: string;
	certificateId: string;
	issuedOn: string;
};

/** what a design shows before it is issued to anyone */
export const PLACEHOLDER_CERTIFICATE_FIELDS: CertificateFields = {
	issuerName: "[issuer.name]",
	recipientName: "[recipient.name]",
	groupName: "[group.name]",
	year: String(new Date().getFullYear()),
	certificateId: "[certificate.uuid]",
	issuedOn: "[certificate.issued_on]",
};
