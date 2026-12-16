import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { RouteError } from "@/components/shared/route-error";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { certificateQueryOptions } from "@/features/certificates/api/certificate-queries";
import { CertificateDetail } from "@/features/certificates/components/certificate-detail";
import { toIssuedCertificate } from "@/features/certificates/to-issued-certificate";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/certificates/$certificateId")({
	loader: async ({ context: { queryClient }, params }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) throw notFound();
		try {
			await queryClient.ensureQueryData(certificateQueryOptions(workspace.id, params.certificateId));
		} catch (error) {
			if (isApiError(error, 404) || isApiError(error, 400)) throw notFound();
			throw error;
		}
	},
	pendingComponent: () => <Skeleton className="m-6 h-96 rounded-xl" />,
	errorComponent: RouteError,
	notFoundComponent: CertificateNotFound,
	component: CertificatePage,
});

function CertificatePage() {
	const { certificateId } = Route.useParams();
	const { activeWorkspace } = useSession();
	const { data } = useSuspenseQuery(certificateQueryOptions(activeWorkspace.id, certificateId));
	// ponytail: read-only until PATCH /v1/certificates/{id} (phase 3); the form doesn't save yet
	return (
		<CertificateDetail certificate={toIssuedCertificate(data)} code={data.code} version={data.updatedAt.getTime()} />
	);
}

function CertificateNotFound() {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
			<p className="text-muted-foreground">This certificate doesn't exist.</p>
			<Button variant="outline" nativeButton={false} render={<Link to="/certificates" />}>
				Back to All Certificates
			</Button>
		</div>
	);
}
