import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { getObjectBytes, putPrivateObject } from "@/libs/s3";
import { deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { findById, insert } from "@/repositories/asset";
import { create as createDesign } from "@/repositories/design";
import { addMember } from "@/repositories/workspace";
import { MeResponseSchema } from "@/routes/v1/auth/schema";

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

test("only the uploader can delete an image, not even the workspace owner", async () => {
	const owner = await signUp();
	const member = await signUp();
	await addMember({ workspaceId: owner.workspaceId, userId: member.userId, role: "member" });
	await app.request(`/v1/workspaces/${owner.workspaceId}/activate`, {
		method: "POST",
		headers: { Cookie: member.cookie },
	});
	const asset = await insert({
		workspaceId: owner.workspaceId,
		uploadedById: member.userId,
		name: "logo.png",
		contentType: "image/png",
		sizeBytes: 100,
		width: 600,
		height: 200,
		storageKey: "test/logo.png",
	});
	const remove = (cookie: string) =>
		app.request(`/v1/assets/${asset.id}`, { method: "DELETE", headers: { Cookie: cookie } });

	expect((await remove(owner.cookie)).status).toBe(403);
	expect((await remove(member.cookie)).status).toBe(204);
	expect((await remove(member.cookie)).status).toBe(404);
});

test("deleting for good also deletes the file, unless another design uses it", async () => {
	const { cookie, userId, workspaceId } = await signUp();
	const upload = async () => {
		const storageKey = `test/${crypto.randomUUID()}.png`;
		await putPrivateObject({
			key: storageKey,
			body: new Uint8Array([1]),
			contentType: "image/png",
		});
		return insert({
			workspaceId,
			uploadedById: userId,
			name: "background.png",
			contentType: "image/png",
			sizeBytes: 1,
			width: 600,
			height: 200,
			storageKey,
		});
	};
	const designUsing = (assetId: string) =>
		createDesign({
			workspaceId,
			createdById: userId,
			name: "Design",
			kind: "certificate",
			document: { elements: [{ kind: "image", assetId: `asset:${assetId}` }] },
		});
	const removeFrom = (id: string, designId: string) =>
		app.request(`/v1/assets/${id}?permanent=true&designId=${designId}`, {
			method: "DELETE",
			headers: { Cookie: cookie },
		});

	const unused = await upload();
	// the design it was removed from isn't saved yet, so it still has the image
	expect((await removeFrom(unused.id, (await designUsing(unused.id)).id)).status).toBe(204);
	expect(await getObjectBytes(unused.storageKey)).toBeNull();
	expect(await findById(unused.id, workspaceId)).toBeNull();

	const shared = await upload();
	await designUsing(shared.id);
	expect((await removeFrom(shared.id, (await designUsing(shared.id)).id)).status).toBe(204);
	expect(await getObjectBytes(shared.storageKey)).not.toBeNull();
	expect((await findById(shared.id, workspaceId))?.archivedAt).not.toBeNull();
});
