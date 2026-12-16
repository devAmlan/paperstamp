import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { WorkspaceGeneralSettings } from "@/features/workspace-settings/components/workspace-general-settings";

export const Route = createFileRoute("/settings/workspace/general")({ component: WorkspaceGeneralPage });

function WorkspaceGeneralPage() {
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger className="md:hidden" />
				<Separator orientation="vertical" className="h-4 md:hidden" />
				<h1 className="font-medium">General</h1>
			</header>
			<WorkspaceGeneralSettings />
		</>
	);
}
