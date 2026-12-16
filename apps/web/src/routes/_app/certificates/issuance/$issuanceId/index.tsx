import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { RouteError } from "@/components/shared/route-error";
import { Skeleton } from "@/components/ui/skeleton";
import { issuanceQueryOptions } from "@/features/certificates/api/issuance-queries";
import { IssuanceHeader } from "@/features/certificates/components/issuance-header";
import { IssuanceNotFound } from "@/features/certificates/components/issuance-not-found";
import { IssuanceTable } from "@/features/certificates/components/issuance-table";
import { loadIssuance } from "@/features/certificates/issuance-loader";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/_app/certificates/issuance/$issuanceId/")({
	loader: ({ context: { queryClient }, params }) => loadIssuance(queryClient, params.issuanceId),
	pendingComponent: () => <Skeleton className="m-6 h-96 rounded-xl" />,
	errorComponent: RouteError,
	notFoundComponent: IssuanceNotFound,
	component: IssuanceRecipientsPage,
});

function IssuanceRecipientsPage() {
	const { issuanceId } = Route.useParams();
	const { activeWorkspace } = useSession();
	const { data: issuance } = useSuspenseQuery(issuanceQueryOptions(activeWorkspace.id, issuanceId));

	// once issued, the recipients are fixed: show the progress instead
	if (issuance.status !== "draft") {
		return <Navigate to="/certificates/issuance/$issuanceId/preview" params={{ issuanceId }} replace />;
	}
	return (
		<>
			<IssuanceHeader issuance={issuance} workspaceId={activeWorkspace.id} step={0} />
			<IssuanceTable issuance={issuance} workspaceId={activeWorkspace.id} />
		</>
	);
}
