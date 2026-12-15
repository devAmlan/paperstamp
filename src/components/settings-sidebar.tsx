import { Link } from "@tanstack/react-router";
import {
	BracesIcon,
	// CodeIcon,
	DownloadIcon,
	// FileClockIcon,
	// LandmarkIcon,
	// MailIcon,
	SettingsIcon,
	// TypeIcon,
	UserIcon,
	UsersIcon,
	ShieldCheckIcon,
	ChevronLeftIcon,
	Paintbrush
} from "lucide-react";
import type { ComponentProps } from "react";
import { type NavGroup, NavMain } from "@/components/nav-main";
import {
	Sidebar,
	SidebarContent,
	SidebarHeader,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useCan } from "@/hooks/use-can";

// ponytail: only Account, Export History, Workspace › General, Team Members, Roles & Permissions and Issuer › Branding are built; the rest render as "#" until their pages exist
const groups: NavGroup[] = [
	{
		label: "User",
		items: [
			{ title: "Account", to: "/settings/account", icon: <UserIcon /> },
			{ title: "Export History", to: "/settings/export-history", icon: <DownloadIcon /> },
		],
	},
	{
		label: "Workspace",
		items: [
			{ title: "General", to: "/settings/workspace/general", icon: <SettingsIcon /> },
			{ title: "Branding", to: "/settings/workspace/issuer/branding", icon: <Paintbrush/> },
			// {
			// 	title: "Issuer",
			// 	icon: <LandmarkIcon />,
			// 	children: [
			// 		{ title: "General" },
			// 		{ title: "Branding", to: "/settings/workspace/issuer/branding" },
			// 		{ title: "Custom Domain" },
			// 		{ title: "Issuer's Portal" },
			// 		{ title: "Printing" },
			// 	],
			// },
			// { title: "Email Settings", icon: <MailIcon /> 
			{ title: "Attributes", icon: <BracesIcon /> },
			// { title: "Custom Fonts", icon: <TypeIcon /> },
			{ title: "Team Members", to: "/settings/workspace/team", icon: <UsersIcon /> },
			{ title: "Roles & Permissions", to: "/settings/workspace/permissions", icon: <ShieldCheckIcon /> }
		],
	},
];

/** designers only have their account */
const designerGroups: NavGroup[] = [
	{ label: "User", items: [{ title: "Account", to: "/settings/account", icon: <UserIcon /> }] },
];

export function SettingsSidebar(props: ComponentProps<typeof Sidebar>) {
	const canViewWorkspace = useCan()("workspace.view");
	return (
		<Sidebar collapsible="offcanvas" {...props}>
			<SidebarHeader className="h-14 justify-center border-b">
				<SidebarMenu>
					<SidebarMenuItem>
						<SidebarMenuButton render={<Link to="/dashboard" />} aria-label="Back to the app">
							<ChevronLeftIcon />
							<span className="font-medium">Settings</span>
						</SidebarMenuButton>
					</SidebarMenuItem>
				</SidebarMenu>
			</SidebarHeader>
			<SidebarContent>
				<NavMain groups={canViewWorkspace ? groups : designerGroups} />
			</SidebarContent>
		</Sidebar>
	);
}
