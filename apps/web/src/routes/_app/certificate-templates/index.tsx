import { createFileRoute, Link } from "@tanstack/react-router";
import { SparklesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
	templateListQueryOptions,
	templateOptionsQueryOptions,
} from "@/features/certificate-templates/api/template-queries";
import { CertificateTemplateList } from "@/features/certificate-templates/components/certificate-template-list";
import { resolveTemplateListSearch, toTemplateListParams } from "@/features/certificate-templates/list-search";
import { templateListSearchSchema } from "@/features/certificate-templates/schemas";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/certificate-templates/")({
	validateSearch: templateListSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: async ({ context: { queryClient }, deps }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) return;
		// not awaited: the page opens right away and shows its skeleton (or inline error) itself
		void queryClient.prefetchQuery(
			templateListQueryOptions(workspace.id, toTemplateListParams(resolveTemplateListSearch(deps), new Date())),
		);
		void queryClient.prefetchQuery(templateOptionsQueryOptions);
	},
	component: CertificateTemplatesPage,
});

function CertificateTemplatesPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Certificate Templates</span>
				<Tooltip>
					{/* a disabled button gets no hover or focus, so its wrapper opens the tooltip */}
					<TooltipTrigger
						render={<span />}
						tabIndex={0}
						className="ml-auto inline-flex cursor-not-allowed rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
					>
						<Button variant="outline" className="text-purple-400" disabled>
							<SparklesIcon /> Generate with AI
						</Button>
					</TooltipTrigger>
					<TooltipContent side="bottom">Coming soon</TooltipContent>
				</Tooltip>
				<Button nativeButton={false} render={<Link to="/certificate-templates/create" />}>Create Certificate Template</Button>
			</header>
			<CertificateTemplateList search={search} onSearchChange={(next) => navigate({ search: next })} />
		</>
	);
}
