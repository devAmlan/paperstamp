import { expect, test } from "bun:test";
import { can, PERMISSIONS, RESOURCE_ACTIONS, WORKSPACE_ROLES } from "@/libs/rbac";

test("owner can do everything that exists", () => {
	for (const [resource, actions] of Object.entries(RESOURCE_ACTIONS)) {
		for (const action of actions) {
			expect(can("owner", resource as keyof typeof RESOURCE_ACTIONS, action)).toBe(true);
		}
	}
});

test("roles are ordered: a lower role never has a permission a higher role lacks", () => {
	for (let i = 1; i < WORKSPACE_ROLES.length; i++) {
		const higher = PERMISSIONS[WORKSPACE_ROLES[i - 1]];
		const lower = PERMISSIONS[WORKSPACE_ROLES[i]];
		for (const [resource, actions] of Object.entries(lower)) {
			for (const action of actions ?? []) {
				expect(
					(higher[resource as keyof typeof higher] as readonly string[]).includes(action),
				).toBe(true);
			}
		}
	}
});

test("workspace settings: owner/admin edit, member only views", () => {
	expect(can("admin", "workspace", "edit")).toBe(true);
	expect(can("member", "workspace", "view")).toBe(true);
	expect(can("member", "workspace", "edit")).toBe(false);
});

test("designers only create designs, and only see their own", () => {
	expect(PERMISSIONS.designer).toEqual({ design: ["view", "create", "edit", "delete"] });
	for (const role of ["owner", "admin", "member"] as const) {
		expect(can(role, "design", "viewOthers")).toBe(true);
	}
});

test("everyone deletes their own designs; only the owner deletes other people's", () => {
	for (const role of WORKSPACE_ROLES) {
		expect(can(role, "design", "delete")).toBe(true);
		expect(can(role, "design", "deleteOthers")).toBe(role === "owner");
	}
});
