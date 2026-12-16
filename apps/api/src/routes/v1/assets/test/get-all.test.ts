import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { archive, insert } from "@/repositories/asset";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { AssetListResponseSchema } from "../schema";

const created: string[] = [];

afterEach(async () => {
	await Promise.all(created.splice(0).map(deleteTestUser));
});

test("uploads are paged newest first, without deleted ones", async () => {
	const { cookie, email } = await getAuthCookie(app);
	created.push(email);
	const me = MeResponseSchema.parse(
		await (await app.request("/v1/auth/me", { headers: { Cookie: cookie } })).json(),
	);
	const workspaceId = me.activeWorkspaceId;
	for (const name of ["1.png", "2.png", "deleted.png", "3.png"]) {
		const asset = await insert({
			workspaceId,
			uploadedById: me.user.id,
			name,
			contentType: "image/png",
			sizeBytes: 100,
			width: 600,
			height: 200,
			storageKey: `test/${name}`,
		});
		if (name === "deleted.png") await archive(asset.id, workspaceId);
	}
	const page = async (offset: number) => {
		const res = await app.request(`/v1/assets?limit=2&offset=${offset}`, {
			headers: { Cookie: cookie },
		});
		const { data, pagination } = AssetListResponseSchema.parse(await res.json());
		return { names: data.map((asset) => asset.name), pagination };
	};

	expect(await page(0)).toEqual({
		names: ["3.png", "2.png"],
		pagination: { limit: 2, offset: 0, total: 3 },
	});
	expect(await page(2)).toEqual({
		names: ["1.png"],
		pagination: { limit: 2, offset: 2, total: 3 },
	});
});
