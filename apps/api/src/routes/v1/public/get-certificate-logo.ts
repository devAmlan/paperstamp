import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { rateLimit } from "@/middlewares/rate-limit";
import { findById as findWorkspace } from "@/repositories/workspace";
import { readAsset } from "@/services/asset-service";
import { issuedCertificateOr404 } from "./certificate-lookup";
import type { publicApi } from "./index";
import { BinaryResponseSchema, CertificateCodeParamSchema } from "./schema";

const route = createRoute({
	method: "get",
	tags: ["public"],
	summary: "Issuer logo",
	description:
		"The issuing workspace's logo, shown on the verification page. Reached through a certificate so no other upload is public. Rate limited per IP.",
	path: "/certificates/{code}/logo",
	middleware: [rateLimit("public-certificate-logo", 60, 60)] as const,
	request: { params: CertificateCodeParamSchema },
	responses: {
		200: {
			description: "The image",
			content: {
				"image/png": { schema: BinaryResponseSchema },
				"image/jpeg": { schema: BinaryResponseSchema },
				"image/svg+xml": { schema: BinaryResponseSchema },
			},
		},
		...openApiErrorResponses,
	},
});

export const registerGetPublicCertificateLogo = (api: typeof publicApi) =>
	api.openapi(route, async (c) => {
		const certificate = await issuedCertificateOr404(c.req.valid("param").code);
		const workspace = await findWorkspace(certificate.workspaceId);
		const file = workspace?.logoAssetId
			? await readAsset(workspace.logoAssetId, workspace.id)
			: null;
		if (!file) throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Logo not found" });
		return c.body(new Uint8Array(file.bytes), 200, {
			"Content-Type": file.asset.contentType,
			// short: a replaced logo should show soon
			"Cache-Control": "public, max-age=300",
			// an SVG opened directly can't run anything
			"Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
			"X-Content-Type-Options": "nosniff",
			"Cross-Origin-Resource-Policy": "cross-origin",
		});
	});
