import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { requirePermission } from "@/middlewares/rbac";
import { findRecent } from "@/repositories/asset";
import type { assetsApi } from "./index";
import { AssetListQuerySchema, AssetListResponseSchema } from "./schema";
import { toAssetResponse } from "./serialize";

const route = createRoute({
	method: "get",
	tags: ["asset"],
	summary: "List uploaded images",
	description:
		"The workspace's uploaded images, newest first, for the design editor's Uploads panel.",
	path: "/",
	middleware: [requirePermission("design", "view")] as const,
	request: { query: AssetListQuerySchema },
	responses: {
		200: {
			description: "A page of uploaded images",
			content: { "application/json": { schema: AssetListResponseSchema } },
		},
		...openApiErrorResponses,
	},
});

export const registerGetAllAssets = (api: typeof assetsApi) =>
	api.openapi(route, async (c) => {
		const { limit, offset } = c.req.valid("query");
		const { data, total } = await findRecent(c.get("workspace").id, { limit, offset });
		return c.json({ data: data.map(toAssetResponse), pagination: { limit, offset, total } }, 200);
	});
