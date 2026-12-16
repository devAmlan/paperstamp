export type CertificateTemplateSummary = {
	id: string;
	name: string;
	createdAt: Date;
	designName: string;
};

// ponytail: static sample until certificate templates come from the API
export const CERTIFICATE_TEMPLATES: CertificateTemplateSummary[] = [
	{ id: "c1", name: "The AI Notes", createdAt: new Date(), designName: "My design #1" },
];

export function findCertificateTemplate(id: string): CertificateTemplateSummary | undefined {
	return CERTIFICATE_TEMPLATES.find((t) => t.id === id);
}
