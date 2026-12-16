import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { RouteError } from "@/components/shared/route-error";
import { Skeleton } from "@/components/ui/skeleton";
import { issuanceQueryOptions } from "@/features/certificates/api/issuance-queries";
import { IssuanceHeader } from "@/features/certificates/components/issuance-header";
import { IssuanceNotFound } from "@/features/certificates/components/issuance-not-found";
import { IssuancePreview } from "@/features/certificates/components/issuance-preview";
import { loadIssuance } from "@/features/certificates/issuance-loader";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/_app/certificates/issuance/$issuanceId/preview")({
	loader: ({ context: { queryClient }, params }) => loadIssuance(queryClient, params.issuanceId),
	pendingComponent: () => <Skeleton className="m-6 h-96 rounded-xl" />,
	errorComponent: RouteError,
	notFoundComponent: IssuanceNotFound,
	component: IssuancePreviewPage,
});

function IssuancePreviewPage() {
	const { issuanceId } = Route.useParams();
	const { activeWorkspace } = useSession();
	const { data: issuance } = useSuspenseQuery(issuanceQueryOptions(activeWorkspace.id, issuanceId));

	return (
		<>
			<IssuanceHeader issuance={issuance} workspaceId={activeWorkspace.id} step={1} />
			<IssuancePreview issuance={issuance} workspaceId={activeWorkspace.id} />
		</>
	);
}
