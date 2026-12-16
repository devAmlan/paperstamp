import { afterEach, expect, test } from "bun:test";
import { app } from "@/app";
import { deleteTestUser, getAuthCookie } from "@/libs/utils/cookie-bun-test";
import { createDesign, request, sampleDocument } from "./helpers";

const created: string[] = [];

afterEach(async () => {
	await Promise.all(created.splice(0).map(deleteTestUser));
});

test("a design can't be created or saved without the recipient's name", async () => {
	const { cookie, email } = await getAuthCookie(app);
	created.push(email);
	const document = {
		...sampleDocument,
		elements: sampleDocument.elements.filter((el) => el.id !== "name"),
	};

	const post = await request(cookie, "POST", "", {
		name: "No name",
		kind: "certificate",
		document,
	});
	expect(post.status).toBe(422);
	expect(await post.text()).toContain("[recipient.name]");

	const design = await createDesign(cookie);
	expect((await request(cookie, "PATCH", `/${design.id}`, { document })).status).toBe(422);
	expect((await request(cookie, "PATCH", `/${design.id}`, { name: "Renamed" })).status).toBe(200);
});
