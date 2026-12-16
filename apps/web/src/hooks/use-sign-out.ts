import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@/lib/toast";
import { apiFetch } from "@/lib/api-client";
import { sessionKeys } from "@/lib/session";

/** Leaves the signed-in area after the server ended the session, then drops all cached data of it. */
export function useLeaveSession() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	return async () => {
		// without this the sign-in guard sees the cached session and bounces back to the dashboard
		queryClient.removeQueries({ queryKey: sessionKeys.all });
		await navigate({ to: "/sign-in", replace: true });
		queryClient.clear();
	};
}

/** Ends the session, leaves the signed-in area, then drops all cached data of the old session. */
export function useSignOut() {
	const leaveSession = useLeaveSession();
	return useMutation({
		mutationFn: () => apiFetch("/v1/auth/sign-out", { method: "POST" }),
		onSuccess: leaveSession,
		onError: () => toast.error("Couldn't log out. Please try again."),
	});
}
