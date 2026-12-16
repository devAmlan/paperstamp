import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { insert } from "@/repositories/asset";
import { addMember } from "@/repositories/workspace";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { BrandingResponseSchema } from "../schema";

const created: string[] = [];

afterEach(async () => {
	await Promise.all(created.splice(0).map(deleteTestUser));
});

async function signUp() {
	const { cookie, email } = await getAuthCookie(app);
	created.push(email);
	const res = await app.request("/v1/auth/me", { headers: { Cookie: cookie } });
	const me = MeResponseSchema.parse(await res.json());
	return { cookie, userId: me.user.id, workspaceId: me.activeWorkspaceId };
}

/** an uploaded image's row (no file in storage) */
async function addLogo(workspaceId: string): Promise<string> {
	const asset = await insert({
		workspaceId,
		name: "logo.png",
		contentType: "image/png",
		sizeBytes: 100,
		width: 600,
		height: 200,
		storageKey: "test/logo.png",
	});
	return `asset:${asset.id}`;
}

function put(cookie: string, body: unknown) {
	return app.request("/v1/workspace/branding", {
		method: "PUT",
		headers: { Cookie: cookie, "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});
}

async function get(cookie: string) {
	const res = await app.request("/v1/workspace/branding", { headers: { Cookie: cookie } });
	expect(res.status).toBe(200);
	return BrandingResponseSchema.parse(await res.json());
}

test("branding is empty at first, then saved and cleared", async () => {
	const { cookie, workspaceId } = await signUp();
	expect(await get(cookie)).toEqual({ logo: null, brandColor: null });

	const logoAssetId = await addLogo(workspaceId);
	expect((await put(cookie, { logoAssetId, brandColor: "#1d6ce0" })).status).toBe(200);
	const saved = await get(cookie);
	expect(saved.logo?.assetId).toBe(logoAssetId);
	expect(saved.brandColor).toBe("#1D6CE0");

	expect((await put(cookie, { logoAssetId: null, brandColor: "#1D6CE0" })).status).toBe(200);
	expect((await get(cookie)).logo).toBeNull();
});

test("rejects another workspace's image and invalid values", async () => {
	const { cookie } = await signUp();
	const other = await signUp();

	const foreign = await addLogo(other.workspaceId);
	expect((await put(cookie, { logoAssetId: foreign, brandColor: "#1D6CE0" })).status).toBe(404);
	expect((await put(cookie, { logoAssetId: "nope", brandColor: "#1D6CE0" })).status).toBe(404);
	expect((await put(cookie, { logoAssetId: null, brandColor: "blue" })).status).toBe(400);
	expect(await get(cookie)).toEqual({ logo: null, brandColor: null });
});

test("a plain member can see branding but not change it", async () => {
	const owner = await signUp();
	const member = await signUp();
	await addMember({ workspaceId: owner.workspaceId, userId: member.userId, role: "member" });
	await app.request(`/v1/workspaces/${owner.workspaceId}/activate`, {
		method: "POST",
		headers: { Cookie: member.cookie },
	});

	await get(member.cookie);
	expect((await put(member.cookie, { logoAssetId: null, brandColor: "#1D6CE0" })).status).toBe(403);
});
