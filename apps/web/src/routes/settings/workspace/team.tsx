import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { TeamMembers } from "@/features/team/components/team-members";

export const Route = createFileRoute("/settings/workspace/team")({ component: TeamPage });

function TeamPage() {
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger className="md:hidden" />
				<Separator orientation="vertical" className="h-4 md:hidden" />
				<h1 className="font-medium">Team Members</h1>
			</header>
			<TeamMembers />
		</>
	);
}
