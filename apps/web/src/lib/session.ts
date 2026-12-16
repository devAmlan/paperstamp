import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch, isApiError } from "@/lib/api-client";

export const userSchema = z.object({
	id: z.string(),
	name: z.string(),
	email: z.string(),
	createdAt: z.string(),
});

export const workspaceSchema = z.object({
	id: z.string(),
	name: z.string(),
	plan: z.enum(["starter", "pro", "business"]),
	role: z.enum(["owner", "admin", "member", "designer"]),
	supportEmail: z.string().nullable(),
});

/** what the caller may do in the active workspace, keyed "resource.action"; see `@/lib/permissions` */
export const sessionPermissionsSchema = z.record(z.string(), z.boolean());

export const sessionSchema = z.object({
	user: userSchema,
	workspaces: z.array(workspaceSchema),
	activeWorkspaceId: z.string(),
	permissions: sessionPermissionsSchema,
});

export type User = z.infer<typeof userSchema>;
export type Workspace = z.infer<typeof workspaceSchema>;
export type Session = z.infer<typeof sessionSchema>;

export const sessionKeys = {
	all: ["session"] as const,
	me: () => [...sessionKeys.all, "me"] as const,
};

/** The signed-in user's session, or `null` when signed out. */
async function fetchSession(): Promise<Session | null> {
	try {
		return await apiFetch("/v1/auth/me", { schema: sessionSchema });
	} catch (error) {
		if (isApiError(error, 401)) {
			return null;
		}
		throw error;
	}
}

export const sessionQueryOptions = queryOptions({
	queryKey: sessionKeys.me(),
	queryFn: fetchSession,
	staleTime: 5 * 60 * 1000,
});

/** The session's active workspace, falling back to the first one. */
export function getActiveWorkspace(session: Session): Workspace | undefined {
	return (
		session.workspaces.find((workspace) => workspace.id === session.activeWorkspaceId) ??
		session.workspaces[0]
	);
}

const PLAN_LABELS: Record<Workspace["plan"], string> = {
	starter: "Starter",
	pro: "Pro",
	business: "Business",
};

export function formatPlan(plan: Workspace["plan"]): string {
	return PLAN_LABELS[plan];
}

/** Only same-origin paths are allowed as post-sign-in destinations (no open redirects). */
export function safeRedirectPath(path: string | undefined): string | undefined {
	if (!path?.startsWith("/") || path.startsWith("//")) {
		return undefined;
	}
	return path;
}
