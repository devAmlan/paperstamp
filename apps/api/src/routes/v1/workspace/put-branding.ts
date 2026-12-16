import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { requirePermission } from "@/middlewares/rbac";
import { findById as findAsset } from "@/repositories/asset";
import { updateIfExists } from "@/repositories/workspace";
import { toAssetResponse } from "@/routes/v1/assets/serialize";
import { uploadedAssetId } from "@/services/asset-service";
import type { workspaceApi } from "./index";
import { BrandingResponseSchema, PutBrandingSchema } from "./schema";

const route = createRoute({
	method: "put",
	tags: ["workspace"],
	summary: "Save workspace branding",
	description:
		"Owners and admins only. The logo must be an image uploaded to this workspace (`POST /assets`).",
	path: "/branding",
	middleware: [requirePermission("workspace", "edit")] as const,
	request: {
		body: { required: true, content: { "application/json": { schema: PutBrandingSchema } } },
	},
	responses: {
		200: {
			description: "The saved branding",
			content: { "application/json": { schema: BrandingResponseSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerPutBranding = (api: typeof workspaceApi) =>
	api.openapi(route, async (c) => {
		const { logoAssetId, brandColor } = c.req.valid("json");
		const workspaceId = c.get("workspace").id;

		const uploadId = logoAssetId === null ? null : uploadedAssetId(logoAssetId);
		const logo = uploadId ? await findAsset(uploadId, workspaceId) : null;
		if (logoAssetId !== null && !logo) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Logo image not found" });
		}

		const updated = await updateIfExists(workspaceId, {
			logoAssetId: logo?.id ?? null,
			brandColor,
		});
		if (!updated) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Workspace not found" });
		}
		return c.json({ logo: logo && toAssetResponse(logo), brandColor: updated.brandColor }, 200);
	});
