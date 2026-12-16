import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SettingsSidebar } from "@/components/settings-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { keepDesignersToDesigns, requireSession } from "@/lib/route-guards";

export const Route = createFileRoute("/settings")({
	beforeLoad: async ({ context: { queryClient }, location }) => {
		await requireSession({ queryClient, currentPath: location.href });
		await keepDesignersToDesigns(queryClient, location.pathname);
	},
	component: SettingsLayout,
});

function SettingsLayout() {
	return (
		<SidebarProvider>
			<SettingsSidebar />
			<SidebarInset className="h-svh overflow-hidden">
				<Outlet />
			</SidebarInset>
		</SidebarProvider>
	);
}
