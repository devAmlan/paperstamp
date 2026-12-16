import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { requirePermission } from "@/middlewares/rbac";
import { archive, findById } from "@/repositories/asset";
import { deleteAssetFile } from "@/services/asset-service";
import type { assetsApi } from "./index";
import { AssetIdParamSchema, DeleteAssetQuerySchema } from "./schema";

const route = createRoute({
	method: "delete",
	tags: ["asset"],
	summary: "Delete an uploaded image",
	description:
		"Only the person who uploaded the image can delete it. Removes it from the workspace's uploads; designs and certificates that already use it keep showing it. With `permanent`, the stored file is deleted too, unless another design, issued certificates or the workspace logo use it.",
	path: "/{id}",
	middleware: [requirePermission("design", "edit")] as const,
	request: { params: AssetIdParamSchema, query: DeleteAssetQuerySchema },
	responses: {
		204: { description: "The image was removed from the uploads" },
		...openApiErrorResponses,
	},
});

export const registerDeleteAsset = (api: typeof assetsApi) =>
	api.openapi(route, async (c) => {
		const { id } = c.req.valid("param");
		const { permanent, designId } = c.req.valid("query");
		const workspaceId = c.get("workspace").id;
		const asset = await findById(id, workspaceId);
		// one already removed from the uploads can still have its file deleted
		if (!asset || (asset.archivedAt && !permanent)) {
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Image not found" });
		}
		if (asset.uploadedById !== c.get("user").id) {
			throw new OpenStatusApiError({
				code: "FORBIDDEN",
				message: "Only the person who uploaded this image can delete it",
			});
		}
		if (permanent) await deleteAssetFile(asset, designId);
		else await archive(id, workspaceId);
		return c.body(null, 204);
	});
