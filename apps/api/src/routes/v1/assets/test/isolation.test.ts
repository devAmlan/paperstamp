import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { findById, insert } from "@/repositories/asset";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { AssetListResponseSchema } from "../schema";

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

test("people outside a workspace can't list, open or delete its uploads", async () => {
	const member = await signUp();
	const outsider = await signUp();
	const asset = await insert({
		workspaceId: member.workspaceId,
		uploadedById: member.userId,
		name: "background.png",
		contentType: "image/png",
		sizeBytes: 100,
		width: 600,
		height: 200,
		storageKey: "test/background.png",
	});
	const request = (path: string, cookie: string, method = "GET") =>
		app.request(`/v1/assets${path}`, { method, headers: { Cookie: cookie } });
	const list = async (cookie: string) =>
		AssetListResponseSchema.parse(await (await request("", cookie)).json()).data.map((a) => a.id);

	expect(await list(member.cookie)).toEqual([asset.id]);
	expect(await list(outsider.cookie)).toEqual([]);
	expect((await request(`/${asset.id}/file`, outsider.cookie)).status).toBe(404);
	expect((await request(`/${asset.id}`, outsider.cookie, "DELETE")).status).toBe(404);
	// can't switch into the workspace to get at them either
	const activate = await app.request(`/v1/workspaces/${member.workspaceId}/activate`, {
		method: "POST",
		headers: { Cookie: outsider.cookie },
	});
	expect(activate.ok).toBe(false);
	expect(await list(outsider.cookie)).toEqual([]);
	expect((await findById(asset.id, member.workspaceId))?.archivedAt).toBeNull();
});
