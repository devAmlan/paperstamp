import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";
import { hasPermission } from "@/lib/permissions";
import { sessionQueryOptions } from "@/lib/session";

/** `beforeLoad` guard for signed-in areas: sends signed-out visitors to sign-in. */
export async function requireSession({
	queryClient,
	currentPath,
}: {
	queryClient: QueryClient;
	currentPath: string;
}): Promise<void> {
	const session = await queryClient.ensureQueryData(sessionQueryOptions);
	if (!session) {
		throw redirect({ to: "/sign-in", search: { redirect: currentPath } });
	}
}

/** the only pages for people who just make design templates (the designer role) */
const DESIGNER_PAGES = /^\/(designs|settings\/account)(\/|$)/;

/**
 * `beforeLoad` guard for signed-in areas, after `requireSession`: designers opening any other page
 * (e.g. the dashboard after signing in) land on Design Templates, or their account in settings.
 */
export async function keepDesignersToDesigns(queryClient: QueryClient, pathname: string): Promise<void> {
	const session = await queryClient.ensureQueryData(sessionQueryOptions);
	if (!session || hasPermission(session.permissions, "workspace.view") || DESIGNER_PAGES.test(pathname)) return;
	throw redirect({ to: pathname.startsWith("/settings") ? "/settings/account" : "/designs" });
}

/**
 * `beforeLoad` guard for sign-in/sign-up: signed-in users go straight to the dashboard.
 * If the session can't be checked (e.g. server down) the page still loads; submitting the
 * form then reports the problem.
 */
export async function redirectIfSignedIn(queryClient: QueryClient): Promise<void> {
	const session = await queryClient.ensureQueryData(sessionQueryOptions).catch(() => null);
	if (session) {
		throw redirect({ to: "/dashboard" });
	}
}
