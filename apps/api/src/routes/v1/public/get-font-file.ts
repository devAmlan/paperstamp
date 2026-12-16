import { createRoute } from "@hono/zod-openapi";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { OpenStatusApiError } from "@/libs/errors/main-util";
import { googleFontCss, googleFontFile } from "@/libs/fonts";
import { rateLimit } from "@/middlewares/rate-limit";
import type { publicApi } from "./index";
import { BinaryResponseSchema, FontFileParamSchema } from "./schema";

const STYLESHEET = "font.css";

const route = createRoute({
	method: "get",
	tags: ["public"],
	summary: "Google font stylesheet or file",
	description:
		"`font.css` declares the font as the family `google:<id>`; the other files are the ones it refers to. Rate limited per IP.",
	path: "/fonts/{id}/{file}",
	// the font picker loads one stylesheet and file per font scrolled past
	middleware: [rateLimit("public-font", 1200, 60)] as const,
	request: { params: FontFileParamSchema },
	responses: {
		200: {
			description: "The stylesheet or font file",
			content: {
				"text/css": { schema: BinaryResponseSchema },
				"font/woff2": { schema: BinaryResponseSchema },
			},
		},
		...openApiErrorResponses,
	},
});

export const registerGetFontFile = (api: typeof publicApi) =>
	api.openapi(route, async (c) => {
		const { id, file } = c.req.valid("param");
		const isStylesheet = file === STYLESHEET;
		// the stylesheet's URLs are relative to its own
		const body = isStylesheet ? await googleFontCss(id, "") : await googleFontFile(id, file);
		if (body === null)
			throw new OpenStatusApiError({ code: "NOT_FOUND", message: "Font not found" });
		return c.body(typeof body === "string" ? body : new Uint8Array(body), 200, {
			"Content-Type": isStylesheet ? "text/css; charset=utf-8" : "font/woff2",
			"Cache-Control": isStylesheet
				? "public, max-age=86400"
				: "public, max-age=31536000, immutable",
			"X-Content-Type-Options": "nosniff",
			"Cross-Origin-Resource-Policy": "cross-origin",
		});
	});
