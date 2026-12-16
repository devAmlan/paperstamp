import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { requirePermission } from "@/middlewares/rbac";
import { findById as findAsset } from "@/repositories/asset";
import { findById as findWorkspace } from "@/repositories/workspace";
import { toAssetResponse } from "@/routes/v1/assets/serialize";
import type { workspaceApi } from "./index";
import { BrandingResponseSchema } from "./schema";

const route = createRoute({
	method: "get",
	tags: ["workspace"],
	summary: "Workspace branding",
	description: "The active workspace's logo and brand color.",
	path: "/branding",
	middleware: [requirePermission("workspace", "view")] as const,
	request: {},
	responses: {
		200: {
			description: "The branding",
			content: { "application/json": { schema: BrandingResponseSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetBranding = (api: typeof workspaceApi) =>
	api.openapi(route, async (c) => {
		const workspace = await findWorkspace(c.get("workspace").id);
		if (!workspace) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Workspace not found" });
		}
		const logo = workspace.logoAssetId
			? await findAsset(workspace.logoAssetId, workspace.id)
			: null;
		return c.json({ logo: logo && toAssetResponse(logo), brandColor: workspace.brandColor }, 200);
	});
