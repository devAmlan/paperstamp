import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { designListQueryOptions } from "@/features/designs/api/design-queries";
import { CreateDesignButton } from "@/features/designs/components/create-design-button";
import { DesignList } from "@/features/designs/components/design-list";
import { resolveDesignListSearch, toDesignListParams } from "@/features/designs/list-search";
import { designListSearchSchema } from "@/features/designs/schemas";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/designs/")({
	validateSearch: designListSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: async ({ context: { queryClient }, deps }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) return;
		// not awaited: the page opens right away and shows its skeleton (or inline error) itself
		void queryClient.prefetchQuery(
			designListQueryOptions(
				workspace.id,
				toDesignListParams(resolveDesignListSearch(deps), new Date()),
			),
		);
	},
	component: DesignsPage,
});

function DesignsPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Design Templates</span>
				<CreateDesignButton className="ml-auto">Create Design Template</CreateDesignButton>
			</header>
			<DesignList search={search} onSearchChange={(next) => navigate({ search: next })} />
		</>
	);
}
