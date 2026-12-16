import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { requirePermission } from "@/middlewares/rbac";
import { findById } from "@/repositories/certificate";
import { engagementOf } from "@/repositories/certificate-event";
import type { certificatesApi } from "./index";
import { CertificateEngagementSchema, CertificateIdParamSchema } from "./schema";

const LATEST_EVENTS = 50;

const route = createRoute({
	method: "get",
	tags: ["certificate"],
	summary: "A certificate's engagement",
	description: "Views, downloads and shares of its public page.",
	path: "/{id}/engagement",
	middleware: [requirePermission("certificate", "view")] as const,
	request: { params: CertificateIdParamSchema },
	responses: {
		200: {
			description: "The engagement",
			content: { "application/json": { schema: CertificateEngagementSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetCertificateEngagement = (api: typeof certificatesApi) =>
	api.openapi(route, async (c) => {
		const certificate = await findById(c.req.valid("param").id, c.get("workspace").id);
		if (!certificate) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Certificate not found" });
		}
		const { counts, events } = await engagementOf(
			certificate.id,
			certificate.workspaceId,
			LATEST_EVENTS,
		);
		return c.json(
			{
				counts,
				events: events.map(({ createdAt, ...event }) => ({
					...event,
					occurredAt: createdAt.toISOString(),
				})),
			},
			200,
		);
	});
