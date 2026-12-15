import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { recipientListQueryOptions } from "@/features/recipients/api/recipient-queries";
import { RecipientList } from "@/features/recipients/components/recipient-list";
import { resolveRecipientListSearch, toRecipientListParams } from "@/features/recipients/list-search";
import { recipientListSearchSchema } from "@/features/recipients/schemas";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/recipients/")({
	validateSearch: recipientListSearchSchema,
	loaderDeps: ({ search }) => search,
	loader: async ({ context: { queryClient }, deps }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) return;
		// not awaited: the page opens right away and shows its skeleton (or inline error) itself
		void queryClient.prefetchQuery(
			recipientListQueryOptions(workspace.id, toRecipientListParams(resolveRecipientListSearch(deps), new Date())),
		);
	},
	component: RecipientsPage,
});

function RecipientsPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Recipients</span>
			</header>
			<RecipientList search={search} onSearchChange={(next) => navigate({ search: next })} />
		</>
	);
}
