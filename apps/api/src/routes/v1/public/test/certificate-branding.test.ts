import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { deleteTestUser } from "@/libs/utils/cookie-bun-test";
import { insert } from "@/repositories/asset";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { PaginatedCertificateResponseSchema } from "@/routes/v1/certificates/schema";
import { addPeople, api, setup, startDraft, waitForJob } from "@/routes/v1/issuances/test/helpers";
import { PublicCertificateSchema } from "../schema";

const created: string[] = [];

afterEach(async () => {
	await Promise.all(created.splice(0).map(deleteTestUser));
});

test("the public certificate shows the issuer's saved branding", async () => {
	const { cookie, email, template } = await setup();
	created.push(email);
	const issuance = await startDraft(cookie, template.id);
	await addPeople(cookie, issuance, [["Ada Lovelace", "ada@example.com"]]);
	const key = { "Idempotency-Key": `test-${crypto.randomUUID()}` };
	await api(cookie, "POST", `/issuances/${issuance.id}/issue`, {}, key);
	await waitForJob(cookie, issuance.id);
	const list = PaginatedCertificateResponseSchema.parse(
		await (await api(cookie, "GET", "/certificates")).json(),
	);
	const path = `/v1/public/certificates/${list.data[0]?.code}`;
	const getPublic = async () =>
		PublicCertificateSchema.parse(await (await app.request(path)).json());

	expect(await getPublic()).toMatchObject({ issuerLogoUrl: null, brandColor: null });
	expect((await app.request(`${path}/logo`)).status).toBe(404);

	const me = MeResponseSchema.parse(await (await api(cookie, "GET", "/auth/me")).json());
	const logo = await insert({
		workspaceId: me.activeWorkspaceId,
		name: "logo.png",
		contentType: "image/png",
		sizeBytes: 100,
		width: 600,
		height: 200,
		storageKey: "test/logo.png",
	});
	await api(cookie, "PUT", "/workspace/branding", {
		logoAssetId: `asset:${logo.id}`,
		brandColor: "#1D6CE0",
	});

	const branded = await getPublic();
	expect(branded.brandColor).toBe("#1D6CE0");
	expect(branded.issuerLogoUrl).toEndWith(`${path}/logo`);
});
