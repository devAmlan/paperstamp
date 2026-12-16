import type { QueryClient } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { issuanceQueryOptions } from "@/features/certificates/api/issuance-queries";
import { isApiError } from "@/lib/api-client";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

/** Route loader: preloads the issuance; missing, discarded or another workspace's → not found. */
export async function loadIssuance(queryClient: QueryClient, issuanceId: string): Promise<void> {
	const session = await queryClient.ensureQueryData(sessionQueryOptions);
	const workspace = session ? getActiveWorkspace(session) : undefined;
	if (!workspace) throw notFound();
	try {
		await queryClient.ensureQueryData(issuanceQueryOptions(workspace.id, issuanceId));
	} catch (error) {
		if (isApiError(error, 404) || isApiError(error, 400)) throw notFound();
		throw error;
	}
}
