import { createHash } from "node:crypto";
import { createRoute } from "@hono/zod-openapi";
import { REDIS_ENABLED, redis } from "@/libs/cache";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { clientIp, rateLimit } from "@/middlewares/rate-limit";
import { create as recordEvent } from "@/repositories/certificate-event";
import { issuedCertificateOr404 } from "./certificate-lookup";
import type { publicApi } from "./index";
import { CertificateCodeParamSchema, CertificateEventSchema } from "./schema";

/** the same visitor doing the same thing again within this time counts once */
const REPEAT_SECONDS = 30 * 60;

const route = createRoute({
	method: "post",
	tags: ["public"],
	summary: "Record a view or share",
	description:
		"Sent by the public certificate page, for analytics. The same visitor repeating it within 30 minutes counts once. Downloads are recorded by the download endpoint. Rate limited per IP.",
	path: "/certificates/{code}/events",
	middleware: [rateLimit("public-certificate-event", 60, 60)] as const,
	request: {
		params: CertificateCodeParamSchema,
		body: { required: true, content: { "application/json": { schema: CertificateEventSchema } } },
	},
	responses: { 204: { description: "Recorded" }, ...openApiErrorResponses },
});

/** Whether it's the first time lately. Keeps only a hash of the visitor; if Redis is down or off, yes. */
async function isFirst(visitor: string, event: string): Promise<boolean> {
	if (!REDIS_ENABLED) return true;
	const hash = createHash("sha256").update(`${visitor}|${event}`).digest("hex");
	try {
		return (await redis.set(`SEEN:${hash}`, 1, "EX", REPEAT_SECONDS, "NX")) === "OK";
	} catch (err) {
		console.error("❌ [public] repeat check failed:", err instanceof Error ? err.message : err);
		return true;
	}
}

export const registerPostCertificateEvent = (api: typeof publicApi) =>
	api.openapi(route, async (c) => {
		const certificate = await issuedCertificateOr404(c.req.valid("param").code);
		const event = c.req.valid("json");
		const visitor = `${clientIp(c)}|${c.req.header("user-agent") ?? ""}`;
		if (await isFirst(visitor, `${certificate.id}|${JSON.stringify(event)}`)) {
			await recordEvent({
				workspaceId: certificate.workspaceId,
				certificateId: certificate.id,
				...event,
			});
		}
		return c.body(null, 204);
	});
