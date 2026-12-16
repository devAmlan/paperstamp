import { Link } from "@tanstack/react-router";
import { ChevronsUpDownIcon, LogOutIcon, SettingsIcon, UserIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { SignOutDialog } from "@/components/shared/sign-out-dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";

/** "Amlan Jyoti Sahoo" → "AS" */
function initials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	const first = parts[0]?.[0] ?? "";
	const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
	return (first + last).toUpperCase() || "?";
}

function UserSummary({ name, email }: { name: string; email: string }) {
	return (
		<>
			<Avatar className="rounded-lg after:rounded-lg">
				<AvatarFallback className="rounded-lg bg-primary/10 font-medium text-primary text-xs">
					{initials(name)}
				</AvatarFallback>
			</Avatar>
			<div className="grid flex-1 text-left text-sm leading-tight">
				<span className="truncate font-medium">{name}</span>
				<span className="truncate text-muted-foreground text-xs">{email}</span>
			</div>
		</>
	);
}

/** The signed-in person at the bottom of the sidebar, with account and workspace settings and log out. */
export function NavUser() {
	const { user } = useSession();
	const { isMobile } = useSidebar();
	const [isSignOutOpen, setIsSignOutOpen] = useState(false);
	// only people who can add teammates (the owner) see the invite shortcut
	const can = useCan();
	const canInvite = can("member.manage");

	return (
		<SidebarMenu>
			<SidebarMenuItem>
				<DropdownMenu>
					<DropdownMenuTrigger
						render={
							<SidebarMenuButton
								size="lg"
								aria-label="Your account"
								className="data-open:bg-sidebar-accent data-open:text-sidebar-accent-foreground"
							/>
						}
					>
						<UserSummary name={user.name} email={user.email} />
						<ChevronsUpDownIcon className="ml-auto" />
					</DropdownMenuTrigger>
					<DropdownMenuContent
						className="w-64"
						align="end"
						side={isMobile ? "bottom" : "right"}
						sideOffset={4}
					>
						<DropdownMenuGroup>
							<DropdownMenuLabel className="flex items-center gap-2 p-2 font-normal text-foreground">
								<UserSummary name={user.name} email={user.email} />
							</DropdownMenuLabel>
						</DropdownMenuGroup>
						<DropdownMenuSeparator />
						<DropdownMenuGroup>
							<DropdownMenuItem className="gap-2 p-2" render={<Link to="/settings/account" />}>
								<UserIcon /> Account Settings
							</DropdownMenuItem>
						</DropdownMenuGroup>
						{can("workspace.view") && (
							<>
								<DropdownMenuSeparator />
								<DropdownMenuGroup>
									<DropdownMenuItem className="gap-2 p-2" render={<Link to="/settings/workspace/general" />}>
										<SettingsIcon /> Workspace Settings
									</DropdownMenuItem>
									{canInvite && (
										<DropdownMenuItem className="gap-2 p-2" render={<Link to="/settings/workspace/team" />}>
											<UserPlusIcon /> Invite Members
										</DropdownMenuItem>
									)}
								</DropdownMenuGroup>
							</>
						)}
						<DropdownMenuSeparator />
						<DropdownMenuItem className="gap-2 p-2" onClick={() => setIsSignOutOpen(true)}>
							<LogOutIcon /> Log Out
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>
				<SignOutDialog open={isSignOutOpen} onOpenChange={setIsSignOutOpen} />
			</SidebarMenuItem>
		</SidebarMenu>
	);
}
