import { useQuery } from "@tanstack/react-query";
import {
	AwardIcon,
	BellIcon,
	ChartLineIcon,
	HomeIcon,
	ImageIcon,
	UsersIcon,
} from "lucide-react";
import type { ComponentProps } from "react";
import { type NavGroup, type NavItem, NavMain } from "@/components/nav-main";
import { GettingStartedCard } from "@/components/getting-started-card";
import { NavUser } from "@/components/nav-user";
import { TeamSwitcher } from "@/components/team-switcher";
import { UsageMeter } from "@/components/usage-meter";
import { unreadActivityQueryOptions } from "@/features/activity";
import { brandingQueryOptions } from "@/features/workspace-settings";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { formatPlan } from "@/lib/session";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarHeader,
	SidebarRail,
} from "@/components/ui/sidebar";

/** "3", or "99+" past that */
function unreadBadge(count: number): string | undefined {
	if (count <= 0) return undefined;
	return count > 99 ? "99+" : String(count);
}

/** the sidebar's sections; Activity (the notification centre) only for those who can see it */
function navGroups(activity: NavItem | null): NavGroup[] {
	return [
		{
			label: "Issue & Track",
			items: [
				{ title: "Dashboard", to: "/dashboard", icon: <HomeIcon /> },
				{
					title: "Certificates",
					icon: <AwardIcon />,
					children: [
						{ title: "Certificate Templates", to: "/certificate-templates" },
						{ title: "All Certificates", to: "/certificates" },
					],
				},
				{ title: "Recipients", to: "/recipients", icon: <UsersIcon /> },
				{ title: "Analytics", to: "/analytics", icon: <ChartLineIcon /> },
				...(activity ? [activity] : []),
			],
		},
		{
			label: "Assets",
			items: [
				{ title: "Design Templates", to: "/designs", icon: <ImageIcon /> },
				// v2 (email): { title: "Email Templates", icon: <MailIcon /> },
			],
		},
	];
}

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
	const { workspaces, activeWorkspace } = useSession();
	const can = useCan();
	const canViewActivity = can("activity.view");
	// designers only have Design Templates
	const canViewWorkspace = can("workspace.view");
	// live over SSE (`activity.created`)
	const unread = useQuery({ ...unreadActivityQueryOptions(activeWorkspace.id), enabled: canViewActivity });
	const unreadCount = unread.data?.count ?? 0;
	const groups = navGroups(
		canViewActivity
			? {
					title: "Activity",
					to: "/activity",
					icon: <BellIcon />,
					badge: unreadBadge(unreadCount),
					badgeLabel: unreadCount > 0 ? `${unreadCount} unread` : undefined,
				}
			: null,
	);
	const branding = useQuery({ ...brandingQueryOptions(activeWorkspace.id), enabled: canViewWorkspace });
	const teams = workspaces.map((workspace) => ({
		id: workspace.id,
		name: workspace.name,
		// the API only gives the active workspace's branding
		logoUrl: workspace.id === activeWorkspace.id ? (branding.data?.logo?.url ?? null) : null,
		plan: formatPlan(workspace.plan),
	}));
	return (
		<Sidebar collapsible="icon" {...props}>
			<SidebarHeader>
				<TeamSwitcher teams={teams} activeTeamId={activeWorkspace.id} />
			</SidebarHeader>
			<SidebarContent>
				<NavMain groups={canViewWorkspace ? groups : groups.filter((group) => group.label === "Assets")} />
			</SidebarContent>
			<SidebarFooter>
				{canViewWorkspace && (
					<div className="flex flex-col gap-2 group-data-[collapsible=icon]:hidden">
						<GettingStartedCard workspaceId={activeWorkspace.id} />
						<UsageMeter workspaceId={activeWorkspace.id} />
					</div>
				)}
				<NavUser />
			</SidebarFooter>
			<SidebarRail />
		</Sidebar>
	);
}
