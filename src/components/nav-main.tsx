import { Link, type LinkProps, useRouterState } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "@/components/ui/sidebar";

export type NavItem = {
	title: string;
	to?: LinkProps["to"];
	/** extra path prefixes that also mark this item active */
	match?: string[];
	icon: ReactNode;
	badge?: string;
	/** what the badge means, for screen readers, e.g. "3 unread" */
	badgeLabel?: string;
	/** shown but not clickable, e.g. a section that isn't available yet */
	isDisabled?: boolean;
	children?: { title: string; to?: LinkProps["to"]; match?: string[] }[];
};

export type NavGroup = { label: string; items: NavItem[] };

// ponytail: only /dashboard is a real route; other urls are "#" placeholders until built
export function NavMain({ groups }: { groups: NavGroup[] }) {
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	return (
		<>
			{groups.map((group) => (
				<SidebarGroup key={group.label}>
					<SidebarGroupLabel>{group.label}</SidebarGroupLabel>
					<SidebarMenu>
						{group.items.map((item) =>
							item.children ? (
								<Collapsible
									key={item.title}
									defaultOpen
									className="group/collapsible"
									render={<SidebarMenuItem />}
								>
									<CollapsibleTrigger render={<SidebarMenuButton tooltip={item.title} />}>
										{item.icon}
										<span>{item.title}</span>
										<ChevronRightIcon className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
									</CollapsibleTrigger>
									<CollapsibleContent>
										<SidebarMenuSub>
											{item.children.map((child) => (
												<SidebarMenuSubItem key={child.title}>
													<SidebarMenuSubButton
														isActive={[child.to, ...(child.match ?? [])].some((p) => !!p && pathname.startsWith(p))}
														render={child.to ? <Link to={child.to} /> : <a href="#" />}
													>
														<span>{child.title}</span>
													</SidebarMenuSubButton>
												</SidebarMenuSubItem>
											))}
										</SidebarMenuSub>
									</CollapsibleContent>
								</Collapsible>
							) : (
								<SidebarMenuItem key={item.title}>
									<SidebarMenuButton
										tooltip={item.title}
										isActive={[item.to, ...(item.match ?? [])].some((p) => !!p && pathname.startsWith(p))}
										disabled={item.isDisabled}
										render={item.isDisabled ? undefined : item.to ? <Link to={item.to} /> : <a href="#" />}
									>
										{item.icon}
										<span>{item.title}</span>
										{item.badge && (
											<Badge variant="secondary" className="ml-auto">
												<span aria-hidden={item.badgeLabel ? true : undefined}>{item.badge}</span>
												{item.badgeLabel && <span className="sr-only">{item.badgeLabel}</span>}
											</Badge>
										)}
									</SidebarMenuButton>
								</SidebarMenuItem>
							),
						)}
					</SidebarMenu>
				</SidebarGroup>
			))}
		</>
	);
}
