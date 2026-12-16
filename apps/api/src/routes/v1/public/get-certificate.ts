import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { publicApiUrl } from "@/libs/issuance/placeholders";
import { todayIso } from "@/libs/issuance/validation";
import { rateLimit } from "@/middlewares/rate-limit";
import { effectiveStatus } from "@/repositories/certificate";
import { findById as findTemplate } from "@/repositories/certificate-template";
import { findById as findWorkspace } from "@/repositories/workspace";
import { issuedCertificateOr404 } from "./certificate-lookup";
import type { publicApi } from "./index";
import { CertificateCodeParamSchema, PublicCertificateSchema } from "./schema";

const route = createRoute({
	method: "get",
	tags: ["public"],
	summary: "Verify a certificate",
	description:
		"What the public verification page shows (the target of the certificate's QR code). Never returns the recipient's email or internal ids. Rate limited per IP.",
	path: "/certificates/{code}",
	middleware: [rateLimit("public-certificate", 60, 60)] as const,
	request: { params: CertificateCodeParamSchema },
	responses: {
		200: {
			description: "The certificate",
			content: { "application/json": { schema: PublicCertificateSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetPublicCertificate = (api: typeof publicApi) =>
	api.openapi(route, async (c) => {
		const certificate = await issuedCertificateOr404(c.req.valid("param").code);
		const [workspace, template] = await Promise.all([
			findWorkspace(certificate.workspaceId),
			findTemplate(certificate.certificateTemplateId, certificate.workspaceId),
		]);
		const status: "valid" | "expired" =
			effectiveStatus(certificate, todayIso()) === "expired" ? "expired" : "valid";
		const url = `${publicApiUrl()}/v1/public/certificates/${certificate.code}`;
		return c.json(
			{
				code: certificate.code,
				recipientName: certificate.name,
				issuerName: workspace?.name ?? "",
				issuerLogoUrl: workspace?.logoAssetId ? `${url}/logo` : null,
				issuerEmail: workspace?.supportEmail ?? null,
				brandColor: workspace?.brandColor ?? null,
				certificateTemplateName: template?.name ?? certificate.certificateTemplate.name,
				certificateTemplateDescription: template?.description ?? null,
				type: template?.type ?? null,
				level: template?.level ?? null,
				format: template?.format ?? null,
				duration:
					template?.durationValue != null && template.durationUnit
						? { value: template.durationValue, unit: template.durationUnit }
						: null,
				skills: template?.skills ?? [],
				issueDate: certificate.issueDate,
				expirationDate: certificate.expirationDate,
				status,
				imageUrl: `${url}/image`,
			},
			200,
		);
	});
