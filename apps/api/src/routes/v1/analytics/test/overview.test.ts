import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { todayIso } from "@/libs/issuance/validation";
import { deleteTestUser } from "@/libs/utils/cookie-bun-test";
import { create as recordEvent } from "@/repositories/certificate-event";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { PaginatedCertificateResponseSchema } from "@/routes/v1/certificates/schema";
import { addPeople, api, setup, startDraft, waitForJob } from "@/routes/v1/issuances/test/helpers";
import { AnalyticsOverviewSchema } from "../schema";

const created: string[] = [];

afterEach(async () => {
	await Promise.all(created.splice(0).map(deleteTestUser));
});

function send(code: string, event: unknown, visitor: string) {
	return app.request(`/v1/public/certificates/${code}/events`, {
		method: "POST",
		headers: { "Content-Type": "application/json", "User-Agent": visitor },
		body: JSON.stringify(event),
	});
}

test("counts views, shares and downloads of issued certificates", async () => {
	const { cookie, email, template } = await setup();
	created.push(email);
	const issuance = await startDraft(cookie, template.id);
	await addPeople(cookie, issuance, [
		["Ada Lovelace", "ada@example.com"],
		["Alan Turing", "alan@example.com"],
	]);
	const key = { "Idempotency-Key": `test-${crypto.randomUUID()}` };
	await api(cookie, "POST", `/issuances/${issuance.id}/issue`, {}, key);
	await waitForJob(cookie, issuance.id);
	const listCertificates = async () =>
		PaginatedCertificateResponseSchema.parse(
			await (await api(cookie, "GET", "/certificates")).json(),
		).data;
	const ada = (await listCertificates()).find((c) => c.name === "Ada Lovelace");
	if (!ada) throw new Error("certificate not issued");

	// the same visitor twice counts once
	for (const visitor of ["first", "first", "second"]) {
		expect((await send(ada.code, { type: "viewed" }, visitor)).status).toBe(204);
	}
	expect((await send(ada.code, { type: "shared", channel: "linkedin" }, "first")).status).toBe(204);
	expect((await send(ada.code, { type: "shared", channel: "fax" }, "first")).status).toBe(400);
	expect((await send("AAAAAAAAAAAAAAAA", { type: "viewed" }, "first")).status).toBe(404);
	const me = MeResponseSchema.parse(await (await api(cookie, "GET", "/auth/me")).json());
	await recordEvent({
		workspaceId: me.activeWorkspaceId,
		certificateId: ada.id,
		type: "downloaded",
		format: "pdf",
	});

	const today = todayIso();
	const getOverview = async (query: string) =>
		AnalyticsOverviewSchema.parse(
			await (await api(cookie, "GET", `/analytics/overview?${query}`)).json(),
		);
	const counts = { issued: 2, viewed: 1, downloaded: 1, shared: 1 };
	const overview = await getOverview(`from=${today}&to=${today}`);
	expect(overview).toMatchObject({
		hasIssued: true,
		totals: counts,
		previous: { issued: 0, viewed: 0, downloaded: 0, shared: 0 },
		interval: "day",
		series: [{ periodStart: today, ...counts }],
		templates: [{ id: template.id, ...counts }],
		topRecipients: [{ name: "Ada Lovelace", views: 2, channels: ["linkedin"] }],
	});
	expect(overview.channels).toEqual([
		{ channel: "linkedin", count: 1 },
		{ channel: "pdf", count: 1 },
	]);

	const other = await getOverview(
		`from=2026-01-01&to=${today}&certificateTemplateId=${crypto.randomUUID()}`,
	);
	expect(other.totals.issued).toBe(0);
	expect(other.interval).toBe("month");
	expect((await api(cookie, "GET", `/analytics/overview?from=${today}&to=2020-01-01`)).status).toBe(
		400,
	);

	// the dashboard counts the same
	expect(await (await api(cookie, "GET", "/dashboard/stats")).json()).toMatchObject({
		issued: 2,
		viewed: 1,
		downloaded: 1,
	});

	// the activity feed has only team actions; views and shares show on the certificate
	const feed = (await (await api(cookie, "GET", "/activity")).json()) as {
		data: { type: string }[];
	};
	expect(feed.data.map((item) => item.type)).toEqual(["issued"]);
	expect((await listCertificates()).find((c) => c.id === ada.id)?.engagement).toMatchObject({
		isViewed: true,
		isShared: true,
	});
});
