import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { can } from "@/libs/rbac";
import { requirePermission } from "@/middlewares/rbac";
import { archive, findById } from "@/repositories/design";
import { invalidateDesignCache } from "./cache";
import type { designsApi } from "./index";
import { DesignIdParamSchema } from "./schema";
import { assertNotUsedByTemplates } from "./template-usage";
import { designViewer } from "./viewer";

const deleteRoute = createRoute({
	method: "delete",
	tags: ["design"],
	summary: "Delete a design",
	description:
		"Archives the design. The owner can delete any published design; everyone else only ones they created. 409 while a certificate template uses it.",
	path: "/{id}",
	middleware: [requirePermission("design", "delete")] as const,
	request: { params: DesignIdParamSchema },
	responses: {
		204: { description: "The design was archived" },
		...openApiErrorResponses,
	},
});

export const registerDeleteDesign = (api: typeof designsApi) => {
	return api.openapi(deleteRoute, async (c) => {
		const { id } = c.req.valid("param");
		const viewer = designViewer(c);
		const design = await findById(id, viewer);
		if (!design) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Design not found" });
		}
		if (
			design.createdById !== viewer.userId &&
			!can(c.get("workspace").role, "design", "deleteOthers")
		) {
			throw new OpenStatusApiError({
				code: "FORBIDDEN",
				message: "You can only delete designs you created",
			});
		}
		await assertNotUsedByTemplates(id, "delete this design");

		const archived = await archive(id, viewer);
		if (!archived) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Design not found" });
		}

		await invalidateDesignCache();
		return c.body(null, 204);
	});
};
