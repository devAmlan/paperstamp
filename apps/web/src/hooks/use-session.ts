import { useSuspenseQuery } from "@tanstack/react-query";
import { getActiveWorkspace, type Session, sessionQueryOptions, type Workspace } from "@/lib/session";

type CurrentSession = Session & { activeWorkspace: Workspace };

/**
 * The signed-in session. Only use under routes guarded by `requireSession`
 * (`/_app`, `/settings`), which guarantee a session with a workspace exists.
 */
export function useSession(): CurrentSession {
	const { data } = useSuspenseQuery(sessionQueryOptions);
	const activeWorkspace = data ? getActiveWorkspace(data) : undefined;
	if (!data || !activeWorkspace) {
		throw new Error("useSession used outside a signed-in route");
	}
	return { ...data, activeWorkspace };
}
