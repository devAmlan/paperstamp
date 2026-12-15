import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { sessionQueryOptions, type Workspace, workspaceSchema } from "@/lib/session";

const workspaceUsageSchema = z.object({
	certificates: z.object({
		used: z.number(),
		limit: z.number().nullable(),
		period: z.literal("year"),
		resetsAt: z.string(),
	}),
	plan: z.enum(["starter", "pro", "business"]),
});

const onboardingSchema = z.object({
	percentComplete: z.number(),
	steps: z.array(z.object({ id: z.string(), label: z.string(), isDone: z.boolean() })),
});

const dashboardStatsSchema = z.object({
	from: z.iso.date(),
	to: z.iso.date(),
	issued: z.number(),
	viewed: z.number(),
	downloaded: z.number(),
	months: z.array(z.object({ periodStart: z.iso.date(), issued: z.number(), downloaded: z.number() })),
});
export type DashboardStats = z.infer<typeof dashboardStatsSchema>;

/** Keys include the workspace id so switching workspace never shows the previous one's data. */
export const workspaceKeys = {
	all: ["workspace"] as const,
	usage: (workspaceId: string) => [...workspaceKeys.all, "usage", workspaceId] as const,
	onboarding: (workspaceId: string) => [...workspaceKeys.all, "onboarding", workspaceId] as const,
	dashboard: (workspaceId: string) => [...workspaceKeys.all, "dashboard", workspaceId] as const,
	analytics: (workspaceId: string) => [...workspaceKeys.all, "analytics", workspaceId] as const,
	/** the activity feed (notification centre), its unread count and review lists */
	activity: (workspaceId: string) => [...workspaceKeys.all, "activity", workspaceId] as const,
};

/** Issued, viewed and downloaded certificates over the last 12 months (dashboard). */
export function dashboardStatsQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: workspaceKeys.dashboard(workspaceId),
		queryFn: () => apiFetch("/v1/dashboard/stats", { schema: dashboardStatsSchema }),
	});
}

/** Certificate usage of the active workspace (sidebar meter). */
export function workspaceUsageQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: workspaceKeys.usage(workspaceId),
		queryFn: () => apiFetch("/v1/workspace/usage", { schema: workspaceUsageSchema }),
	});
}

/** "Getting Started" checklist of the active workspace. */
export function workspaceOnboardingQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: workspaceKeys.onboarding(workspaceId),
		queryFn: () => apiFetch("/v1/workspace/onboarding", { schema: onboardingSchema }),
	});
}

/** Body of `PATCH /workspace`; omitted fields are left unchanged. */
export type WorkspaceUpdate = Partial<Pick<Workspace, "name" | "supportEmail">>;

/** Updates the active workspace and patches it into the cached session (switcher, settings). */
export function useUpdateWorkspace() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (values: WorkspaceUpdate) =>
			apiFetch("/v1/workspace", { method: "PATCH", body: values, schema: workspaceSchema }),
		onSuccess: (workspace) => {
			queryClient.setQueryData(sessionQueryOptions.queryKey, (session) =>
				session
					? {
							...session,
							workspaces: session.workspaces.map((item) =>
								item.id === workspace.id ? workspace : item,
							),
						}
					: session,
			);
		},
	});
}
