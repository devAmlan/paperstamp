import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@/lib/toast";
import { apiFetch } from "@/lib/api-client";
import { workspaceSchema } from "@/lib/session";

/**
 * Makes a workspace the session's active one. Every cached query belonged to the previous
 * workspace, so all of them are refetched before landing on its dashboard.
 */
export function useActivateWorkspace() {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	return useMutation({
		mutationFn: (workspaceId: string) =>
			apiFetch(`/v1/workspaces/${workspaceId}/activate`, {
				method: "POST",
				schema: workspaceSchema,
			}),
		onSuccess: async (workspace) => {
			await queryClient.invalidateQueries();
			await navigate({ to: "/dashboard" });
			toast.success(`Switched to ${workspace.name}`);
		},
		onError: () => toast.error("Couldn't switch workspace. Please try again."),
	});
}
