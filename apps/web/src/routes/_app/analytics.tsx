import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { analyticsSearchSchema } from "@/features/analytics/analytics-search";
import { Analytics } from "@/features/analytics/components/analytics-page";

export const Route = createFileRoute("/_app/analytics")({
	validateSearch: analyticsSearchSchema,
	component: AnalyticsPage,
});

function AnalyticsPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Analytics</span>
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto p-6">
				<Analytics search={search} onSearchChange={(next) => void navigate({ search: next, replace: true })} />
			</div>
		</>
	);
}
