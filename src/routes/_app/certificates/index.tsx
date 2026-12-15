import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { certificateListQueryOptions } from "@/features/certificates/api/certificate-queries";
import { CertificateList } from "@/features/certificates/components/certificate-list";
import { resolveCertificateListSearch, toCertificateListParams } from "@/features/certificates/list-search";
import { certificateListSearchSchema } from "@/features/certificates/schemas";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/certificates/")({
	validateSearch: certificateListSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: async ({ context: { queryClient }, deps }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) return;
		// not awaited: the page opens right away and shows its skeleton (or inline error) itself
		void queryClient.prefetchQuery(
			certificateListQueryOptions(workspace.id, toCertificateListParams(resolveCertificateListSearch(deps))),
		);
	},
	component: AllCertificatesPage,
});

function AllCertificatesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">All Certificates</span>
				<IssueCertificatesButton className="ml-auto">Issue Certificates</IssueCertificatesButton>
			</header>
			<CertificateList search={search} onSearchChange={(next) => navigate({ search: next })} />
		</>
	);
}
