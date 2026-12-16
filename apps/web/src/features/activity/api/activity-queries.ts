import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { certificateKeys, certificateListSchema } from "@/features/certificates";
import { apiFetch } from "@/lib/api-client";
import { workspaceKeys } from "@/lib/workspace";

const activitySchema = z.object({
	id: z.string(),
	type: z.enum([
		"issued",
		"submitted_for_approval",
		"approved",
		"rejected",
		"resubmitted",
		"unapproved",
		"deleted",
	]),
	count: z.number().int(),
	createdAt: z.iso.datetime().transform((value) => new Date(value)),
	actor: z.object({ id: z.string(), name: z.string() }).nullable(),
	certificateTemplateName: z.string().nullable(),
	reason: z.string().nullable(),
	openCount: z.number().int(),
});

const activityListSchema = z.object({
	data: z.array(activitySchema),
	pagination: z.object({ limit: z.number(), offset: z.number(), total: z.number() }),
});

export type Activity = z.infer<typeof activitySchema>;

type Page = { limit: number; offset: number };

/** Under `workspaceKeys.activity`, which the live `activity.created` event refetches. */
export const activityKeys = {
	list: (workspaceId: string, page: Page) =>
		[...workspaceKeys.activity(workspaceId), "list", page.limit, page.offset] as const,
	unread: (workspaceId: string) => [...workspaceKeys.activity(workspaceId), "unread"] as const,
	certificates: (workspaceId: string, id: string, page: Page) =>
		[...workspaceKeys.activity(workspaceId), "certificates", id, page.limit, page.offset] as const,
};

/** One page of the activity's certificates still waiting for someone, by name, to review before acting. */
export function activityCertificatesQueryOptions(workspaceId: string, id: string, page: Page) {
	return queryOptions({
		queryKey: activityKeys.certificates(workspaceId, id, page),
		queryFn: () =>
			apiFetch(
				`/v1/activity/${encodeURIComponent(id)}/certificates?limit=${page.limit}&offset=${page.offset}`,
				{ schema: certificateListSchema },
			),
		placeholderData: (previous) => previous,
	});
}

/** A page of the workspace's activity, newest first (owners and admins only). Kept live over SSE. */
export function activityListQueryOptions(workspaceId: string, page: Page) {
	return queryOptions({
		queryKey: activityKeys.list(workspaceId, page),
		queryFn: () =>
			apiFetch(`/v1/activity?limit=${page.limit}&offset=${page.offset}`, { schema: activityListSchema }),
		staleTime: 30_000,
		placeholderData: (previous) => previous,
	});
}

const unreadSchema = z.object({
	count: z.number().int(),
	seenAt: z.iso.datetime().transform((value) => new Date(value)).nullable(),
});

/** How much activity by others the user hasn't seen yet, for the sidebar badge. Kept live over SSE. */
export function unreadActivityQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: activityKeys.unread(workspaceId),
		queryFn: () => apiFetch("/v1/activity/unread", { schema: unreadSchema }),
		staleTime: 60_000,
	});
}

/** Marks all activity as seen by the user, which clears the badge. */
export function useMarkActivitySeen(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: () => apiFetch("/v1/activity/seen", { method: "POST", body: {}, schema: unreadSchema }),
		onSuccess: (unread) => queryClient.setQueryData(activityKeys.unread(workspaceId), unread),
	});
}

export type ActivityAction = "approve" | "reject" | "resubmit";

const actionResultSchema = z.object({ updated: z.number().int(), ids: z.array(z.string()) });

/**
 * Acts on the certificates of one activity that are still open: approve or reject the ones waiting
 * for approval, or send rejected ones back. The feed and certificate lists refetch afterwards.
 */
export function useActivityAction(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, action, reason }: { id: string; action: ActivityAction; reason?: string }) =>
			apiFetch(`/v1/activity/${encodeURIComponent(id)}/${action}`, {
				method: "POST",
				body: action === "reject" ? { reason: reason || undefined } : {},
				schema: actionResultSchema,
			}),
		onSuccess: () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: workspaceKeys.activity(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: workspaceKeys.dashboard(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: certificateKeys.lists(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: [...certificateKeys.all, "detail", workspaceId] }),
			]),
	});
}
