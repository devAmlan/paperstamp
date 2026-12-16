import { expect, test } from "bun:test";
import { app } from "@/app";
import { TextElementSchema } from "../../designs/schema";

test("lists fonts without signing in", async () => {
	const res = await app.request("/v1/public/fonts");
	expect(res.status).toBe(200);
	const { data } = (await res.json()) as {
		data: { id: string; name: string; weights: number[] }[];
	};
	expect(data.length).toBeGreaterThan(1500);
	expect(data).toContainEqual({ id: "lobster", name: "Lobster", weights: [400] });
});

test("rejects fonts and files that don't exist", async () => {
	expect((await app.request("/v1/public/fonts/not-a-font/font.css")).status).toBe(404);
	expect((await app.request("/v1/public/fonts/not-a-font/latin-400-normal.woff2")).status).toBe(
		404,
	);
	expect((await app.request("/v1/public/fonts/lobster/secrets.json")).status).toBe(400);
});

test("a design's text can use bundled and Google fonts only", () => {
	const { fontFamily } = TextElementSchema.shape;
	expect(fontFamily.safeParse("serif").success).toBe(true);
	expect(fontFamily.safeParse("google:lobster").success).toBe(true);
	expect(fontFamily.safeParse("google:not-a-font").success).toBe(false);
	expect(fontFamily.safeParse("Arial'; color:red").success).toBe(false);
});
