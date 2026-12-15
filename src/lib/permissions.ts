/**
 * Every permission the API checks, as `"resource.action"`. Mirrors the backend's role matrix
 * (`certora-backend/src/libs/rbac/permissions.ts`); `GET /v1/auth/me` returns which of them the
 * caller has in the active workspace, and the API enforces the same rules.
 */
export const PERMISSIONS = [
	"workspace.view",
	"workspace.edit",
	"workspace.delete",
	"member.view",
	"member.manage",
	"design.view",
	"design.viewOthers",
	"design.create",
	"design.edit",
	"design.delete",
	"design.deleteOthers",
	"certificateTemplate.view",
	"certificateTemplate.create",
	"certificateTemplate.edit",
	"certificateTemplate.delete",
	"issuance.view",
	"issuance.create",
	"issuance.edit",
	"issuance.delete",
	"issuance.issue",
	"certificate.view",
	"certificate.delete",
	"certificate.approve",
	"certificate.submit",
	"certificate.export",
	"recipient.view",
	"recipient.edit",
	"recipient.delete",
	"export.view",
	"activity.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Whether the session's permission map allows `permission`; anything missing is denied. */
export function hasPermission(permissions: Readonly<Record<string, boolean>>, permission: Permission): boolean {
	return permissions[permission] === true;
}
