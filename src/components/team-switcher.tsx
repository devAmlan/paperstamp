import { CheckIcon, ChevronsUpDownIcon, LoaderCircleIcon, PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { toast } from "@/lib/toast";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	useSidebar,
} from "@/components/ui/sidebar";
import { useActivateWorkspace } from "@/hooks/use-activate-workspace";
import { cn } from "@/lib/utils";

type Team = {
	id: string;
	name: string;
	logo: ReactNode;
	plan: string;
};

type TeamSwitcherProps = {
	teams: Team[];
	activeTeamId: string;
};

// ponytail: adding workspaces is restricted
export function TeamSwitcher({ teams, activeTeamId }: TeamSwitcherProps) {
	const { isMobile } = useSidebar();
	const activateWorkspace = useActivateWorkspace();
	const activeTeam = teams.find((team) => team.id === activeTeamId) ?? teams[0];
	if (!activeTeam) {
		return null;
	}

	function handleSelectTeam(teamId: string) {
		if (teamId !== activeTeam?.id && !activateWorkspace.isPending) {
			activateWorkspace.mutate(teamId);
		}
	}
	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<SidebarMenuButton
								size="lg"
								className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
							/>
						}
					>
						<div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
							{activeTeam.logo}
						</div>
						<div className="grid flex-1 text-left text-sm leading-tight">
							<span className="truncate font-medium">{activeTeam.name}</span>
							<span className="truncate text-xs">{activeTeam.plan}</span>
						</div>
						{activateWorkspace.isPending ? (
							<LoaderCircleIcon className="ml-auto animate-spin" aria-label="Switching workspace" />
						) : (
							<ChevronsUpDownIcon className="ml-auto" />
						)}
					</DropdownMenuTrigger>
					<DropdownMenuContent
						className="w-64"
						align="start"
						side={isMobile ? "bottom" : "right"}
						sideOffset={4}
					>
						<DropdownMenuGroup>
							{teams.map((team) => {
								const isActive = team.id === activeTeam.id;
								return (
									<DropdownMenuItem
										key={team.id}
										disabled={activateWorkspace.isPending}
										onClick={() => handleSelectTeam(team.id)}
										className={cn("gap-2 p-2", isActive && "bg-accent text-primary")}
									>
										<div className="flex size-6 items-center justify-center rounded-md border">
											{team.logo}
										</div>
										<span className="truncate">{team.name}</span>
										{isActive && <CheckIcon className="ml-auto" />}
									</DropdownMenuItem>
								);
							})}
							<DropdownMenuItem
								className="gap-2 p-2 text-primary"
								onClick={() => toast.info("Creating a new workspace is restricted.")}
							>
								<PlusIcon className="text-primary" />
								Add Workspace
							</DropdownMenuItem>
						</DropdownMenuGroup>
					</DropdownMenuContent>
				</DropdownMenu>
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
