/**
 * Where a certificate is in its life: `pending_approval` / `rejected` apply to certificates issued by
 * admins and members, which an owner approves before they're issued.
 */
export type CertificateState = "draft" | "scheduled" | "pending_approval" | "rejected" | "issued" | "expired";

export type CertificateStatus = {
	state: CertificateState;
	/** why an owner rejected it, when `state` is `rejected` */
	rejectionReason?: string | null;
	isEmailed: boolean;
	isViewed: boolean;
	isShared: boolean;
	isAddedToProfile: boolean;
};

export type IssuedCertificate = {
	id: string;
	/** the public certificate ID (16 characters), as printed and used on the verification page; none for drafts */
	code?: string;
	name: string;
	recipientEmail: string;
	templateName: string;
	/** the issue date; none for drafts */
	createdAt?: Date;
	status: CertificateStatus;
	expiresAt?: Date;
	scheduledAt?: Date;
	/** who issued it (decides who besides the owner may delete it) */
	createdById?: string;
	/** for drafts: the issuance to continue, since a draft isn't a certificate yet */
	issuanceId?: string;
};
