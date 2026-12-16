import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { requirePermission } from "@/middlewares/rbac";
import { create } from "@/repositories/design";
import { invalidateDesignCache } from "./cache";
import type { designsApi } from "./index";
import { assertHasRecipientName } from "./recipient-name";
import { DesignResponseSchema, DesignSchema } from "./schema";
import { toDesignResponse } from "./serialize";

const postRoute = createRoute({
	method: "post",
	tags: ["design"],
	summary: "Create a design",
	description: "The document must have a text element with `[recipient.name]`.",
	path: "/",
	middleware: [requirePermission("design", "create")] as const,
	request: {
		body: {
			description: "The new design",
			required: true,
			content: { "application/json": { schema: DesignSchema } },
		},
	},
	responses: {
		201: {
			description: "The design was created",
			content: { "application/json": { schema: DesignResponseSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerPostDesign = (api: typeof designsApi) => {
	return api.openapi(postRoute, async (c) => {
		const body = c.req.valid("json");
		assertHasRecipientName(body.document);
		const row = await create({
			workspaceId: c.get("workspace").id,
			createdById: c.get("user").id,
			name: body.name,
			kind: body.kind,
			document: body.document,
			isPrivate: body.isPrivate,
		});
		await invalidateDesignCache();
		return c.json(toDesignResponse(row, 0), 201);
	});
};
