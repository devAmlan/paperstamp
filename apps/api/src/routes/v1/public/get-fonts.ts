import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { GOOGLE_FONTS } from "@/libs/fonts";
import type { publicApi } from "./index";
import { FontListSchema } from "./schema";

const route = createRoute({
	method: "get",
	tags: ["public"],
	summary: "List Google fonts",
	description: "Fonts a design's text can use, as `fontFamily: google:<id>`.",
	path: "/fonts",
	responses: {
		200: { description: "Fonts", content: { "application/json": { schema: FontListSchema } } },
		...openApiErrorResponses,
	},
});

export const registerGetFonts = (api: typeof publicApi) =>
	api.openapi(route, (c) =>
		c.json({ data: [...GOOGLE_FONTS] }, 200, { "Cache-Control": "public, max-age=3600" }),
	);
