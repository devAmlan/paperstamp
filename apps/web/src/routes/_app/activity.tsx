import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ActivityList } from "@/features/activity";
import { DEFAULT_PAGE_SIZE, isPageSize } from "@/lib/pagination";

const activitySearchSchema = z.object({
	page: z.number().int().min(1).optional().catch(undefined),
	pageSize: z.number().int().optional().catch(undefined),
});

export const Route = createFileRoute("/_app/activity")({
	validateSearch: activitySearchSchema,
	component: ActivityPage,
});

function ActivityPage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const pageSize = isPageSize(search.pageSize) ? search.pageSize : DEFAULT_PAGE_SIZE;
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Activity</span>
			</header>
			<ActivityList
				page={search.page ?? 1}
				pageSize={pageSize}
				onPageChange={(page) => void navigate({ search: { ...search, page } })}
				onPageSizeChange={(size) => void navigate({ search: { page: undefined, pageSize: size } })}
			/>
		</>
	);
}
