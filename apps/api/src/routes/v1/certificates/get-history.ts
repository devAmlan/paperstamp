import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { requirePermission } from "@/middlewares/rbac";
import { historyOf } from "@/repositories/activity";
import { findById } from "@/repositories/certificate";
import type { certificatesApi } from "./index";
import { CertificateHistorySchema, CertificateIdParamSchema } from "./schema";

const route = createRoute({
	method: "get",
	tags: ["certificate"],
	summary: "A certificate's history",
	description: "Who issued, approved, rejected or resubmitted it, newest first.",
	path: "/{id}/history",
	middleware: [requirePermission("certificate", "view")] as const,
	request: { params: CertificateIdParamSchema },
	responses: {
		200: {
			description: "The history",
			content: { "application/json": { schema: CertificateHistorySchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetCertificateHistory = (api: typeof certificatesApi) =>
	api.openapi(route, async (c) => {
		const certificate = await findById(c.req.valid("param").id, c.get("workspace").id);
		if (!certificate) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Certificate not found" });
		}
		const history = await historyOf(certificate);
		const data = history.map(({ createdAt, ...item }) => ({
			...item,
			occurredAt: createdAt.toISOString(),
		}));
		return c.json({ data }, 200);
	});
