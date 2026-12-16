import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { publishWorkspaceEvent } from "@/libs/events";
import { cookieFromResponse, deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { MeResponseSchema } from "@/routes/v1/auth/schema";
import { api } from "@/routes/v1/issuances/test/helpers";
import { MemberSchema } from "@/routes/v1/workspace/schema";

const created: string[] = [];

afterEach(async () => {
	for (const email of created.splice(0).reverse()) await deleteTestUser(email);
});

const TEAMMATE_PASSWORD = "teammate-password-1";

/** An owner and an admin teammate signed in to the owner's workspace, with the stream open. */
async function adminWatching() {
	const { cookie: owner, email } = await getAuthCookie(app);
	created.push(email);
	const adminEmail = `test-${crypto.randomUUID()}@example.com`;
	created.push(adminEmail);
	const added = await api(owner, "POST", "/workspace/members", {
		name: "Admin Teammate",
		email: adminEmail,
		password: TEAMMATE_PASSWORD,
		role: "admin",
	});
	expect(added.status).toBe(201);
	const adminId = MemberSchema.parse(((await added.json()) as { member: unknown }).member).userId;
	const workspaceId = MeResponseSchema.parse(
		await (await api(owner, "GET", "/auth/me")).json(),
	).activeWorkspaceId;

	const signIn = await app.request("/v1/auth/sign-in", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email: adminEmail, password: TEAMMATE_PASSWORD }),
	});
	const admin = cookieFromResponse(signIn);
	await api(admin, "POST", `/workspaces/${workspaceId}/activate`);

	const res = await api(admin, "GET", "/events");
	expect(res.status).toBe(200);
	if (!res.body) throw new Error("No event stream");
	const reader = res.body.getReader();
	/** the next chunk of the stream, or `null` once the server has closed it */
	const next = async () => {
		const { done, value } = await reader.read();
		return done ? null : new TextDecoder().decode(value);
	};
	expect(await next()).toContain("event: ready");

	const publish = () =>
		publishWorkspaceEvent(workspaceId, {
			type: "certificates.changed",
			reason: "issued",
			count: 1,
			actorId: null,
		});
	await publish();
	expect(await next()).toContain("event: certificates.changed");

	return { owner, adminId, next, publish };
}

test("a removed teammate gets no further events and the stream closes", async () => {
	const { owner, adminId, next, publish } = await adminWatching();

	expect((await api(owner, "DELETE", `/workspace/members/${adminId}`)).ok).toBe(true);
	await publish();

	expect(await next()).toBeNull();
});

test("a role change closes the stream so it reopens with the new role", async () => {
	const { owner, adminId, next, publish } = await adminWatching();

	expect(
		(await api(owner, "PATCH", `/workspace/members/${adminId}`, { role: "designer" })).ok,
	).toBe(true);
	await publish();

	expect(await next()).toBeNull();
});
