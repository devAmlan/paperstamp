import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { RouteError } from "@/components/shared/route-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { recipientQueryOptions } from "@/features/recipients/api/recipient-queries";
import { RecipientDetail } from "@/features/recipients/components/recipient-detail";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/recipients/$recipientId")({
	loader: async ({ context: { queryClient }, params }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) throw notFound();
		try {
			await queryClient.ensureQueryData(recipientQueryOptions(workspace.id, params.recipientId));
		} catch (error) {
			if (isApiError(error, 404) || isApiError(error, 400)) throw notFound();
			throw error;
		}
	},
	pendingComponent: () => <Skeleton className="m-6 h-96 rounded-xl" />,
	errorComponent: RouteError,
	notFoundComponent: RecipientNotFound,
	component: RecipientPage,
});

function RecipientPage() {
	const { recipientId } = Route.useParams();
	const { activeWorkspace } = useSession();
	const { data } = useSuspenseQuery(recipientQueryOptions(activeWorkspace.id, recipientId));
	return <RecipientDetail recipient={data} />;
}

function RecipientNotFound() {
	return (
		<div className="flex flex-col items-center gap-3 p-24 text-center">
			<h1 className="text-xl font-semibold">Recipient not found</h1>
			<p className="text-sm text-muted-foreground">They may have been deleted, or belong to another workspace.</p>
			<Button variant="outline" nativeButton={false} render={<Link to="/recipients" />}>
				Back to Recipients
			</Button>
		</div>
	);
}
