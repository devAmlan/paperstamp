import { expect, test } from "bun:test";
import { app } from "@/app";

test("GET /v1/openapi generates the spec", async () => {
	const res = await app.request("/v1/openapi");

	expect(res.status).toBe(200);
});
