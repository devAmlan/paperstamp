import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { sessionKeys } from "@/lib/session";

export const PERMISSION_KEYS = ["certificate.export"] as const;
export type PermissionKey = (typeof PERMISSION_KEYS)[number];
/** designers only make design templates, so there's nothing to switch */
export type ConfigurableRole = "admin" | "member";

const permissionMapSchema = z.object({ "certificate.export": z.boolean() });

const settingsSchema = z.object({
	permissions: z.array(z.object({ key: z.enum(PERMISSION_KEYS), label: z.string(), description: z.string() })),
	roles: z.object({
		owner: permissionMapSchema,
		admin: permissionMapSchema,
		member: permissionMapSchema,
		designer: permissionMapSchema,
	}),
	members: z.array(z.object({ userId: z.string(), overrides: permissionMapSchema.partial() })),
});
export type PermissionSettings = z.infer<typeof settingsSchema>;

export const permissionKeys = {
	settings: (workspaceId: string) => ["permissions", workspaceId] as const,
};

/** Owner-only: what can be switched, each role's setting and per-person exceptions. */
export function permissionSettingsQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: permissionKeys.settings(workspaceId),
		queryFn: () => apiFetch("/v1/workspace/permissions", { schema: settingsSchema }),
	});
}

export function usePermissionMutations(workspaceId: string) {
	const queryClient = useQueryClient();
	const onSuccess = (settings: PermissionSettings) => {
		queryClient.setQueryData(permissionKeys.settings(workspaceId), settings);
		void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
	};
	const setRole = useMutation({
		mutationFn: ({ role, key, allowed }: { role: ConfigurableRole; key: PermissionKey; allowed: boolean }) =>
			apiFetch(`/v1/workspace/permissions/roles/${role}`, {
				method: "PUT",
				body: { [key]: allowed },
				schema: settingsSchema,
			}),
		onSuccess,
	});
	const setMember = useMutation({
		mutationFn: ({ userId, key, allowed }: { userId: string; key: PermissionKey; allowed: boolean | null }) =>
			apiFetch(`/v1/workspace/permissions/members/${userId}`, {
				method: "PUT",
				body: { [key]: allowed },
				schema: settingsSchema,
			}),
		onSuccess,
	});
	return { setRole, setMember };
}
