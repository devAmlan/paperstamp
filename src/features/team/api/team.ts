import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

export const MEMBER_ROLES = ["owner", "admin", "member", "designer"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];
/** roles an owner can give someone; there is one owner */
export type TeammateRole = Exclude<MemberRole, "owner">;

export const ROLE_LABELS: Record<MemberRole, string> = {
	owner: "Owner",
	admin: "Admin",
	member: "Member",
	designer: "Designer",
};

/** roles the owner can give, in the order they're offered */
export const TEAMMATE_ROLES = ["admin", "member", "designer"] as const satisfies readonly TeammateRole[];

export const ROLE_DESCRIPTIONS: Record<TeammateRole, string> = {
	admin: "Manages designs, templates and workspace settings. Their certificates need the owner's approval.",
	member: "Creates designs and templates and issues certificates, which need the owner's approval. Can't delete.",
	designer: "Only creates design templates, and only sees their own.",
};

const memberSchema = z.object({
	userId: z.string(),
	name: z.string(),
	email: z.string(),
	role: z.enum(MEMBER_ROLES),
	joinedAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
});
export type Member = z.infer<typeof memberSchema>;

const memberListSchema = z.object({ data: z.array(memberSchema) });
const addMemberResultSchema = z.object({ member: memberSchema, accountCreated: z.boolean() });

export const teamKeys = {
	members: (workspaceId: string) => ["team", "members", workspaceId] as const,
};

export function membersQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: teamKeys.members(workspaceId),
		queryFn: () => apiFetch("/v1/workspace/members", { schema: memberListSchema }),
	});
}

export type AddTeammateValues = { name: string; email: string; password: string; role: TeammateRole };

/** Adds, re-roles or removes teammates (owners only); the member list refreshes after each. */
export function useTeamMutations(workspaceId: string) {
	const queryClient = useQueryClient();
	const refresh = () => queryClient.invalidateQueries({ queryKey: teamKeys.members(workspaceId) });
	const path = (userId: string) => `/v1/workspace/members/${encodeURIComponent(userId)}`;
	return {
		add: useMutation({
			mutationFn: (values: AddTeammateValues) =>
				apiFetch("/v1/workspace/members", { method: "POST", body: values, schema: addMemberResultSchema }),
			onSuccess: refresh,
		}),
		changeRole: useMutation({
			mutationFn: ({ userId, role }: { userId: string; role: TeammateRole }) =>
				apiFetch(path(userId), { method: "PATCH", body: { role }, schema: memberSchema }),
			onSuccess: refresh,
		}),
		remove: useMutation({
			mutationFn: (userId: string) => apiFetch(path(userId), { method: "DELETE" }),
			onSuccess: refresh,
		}),
	};
}
