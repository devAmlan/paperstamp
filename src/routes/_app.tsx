import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useWorkspaceLiveUpdates } from "@/features/certificates";
import { keepDesignersToDesigns, requireSession } from "@/lib/route-guards";

export const Route = createFileRoute("/_app")({
	beforeLoad: async ({ context: { queryClient }, location }) => {
		await requireSession({ queryClient, currentPath: location.href });
		await keepDesignersToDesigns(queryClient, location.pathname);
	},
	component: AppLayout,
});

function AppLayout() {
	useWorkspaceLiveUpdates();
	return (
		<SidebarProvider>
			<AppSidebar />
			<SidebarInset className="h-svh overflow-hidden">
				<Outlet />
			</SidebarInset>
		</SidebarProvider>
	);
}
