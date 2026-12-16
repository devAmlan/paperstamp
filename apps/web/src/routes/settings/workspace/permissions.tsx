import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { RolePermissions } from "@/features/permissions/components/role-permissions";

export const Route = createFileRoute("/settings/workspace/permissions")({ component: PermissionsPage });

function PermissionsPage() {
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger className="md:hidden" />
				<Separator orientation="vertical" className="h-4 md:hidden" />
				<h1 className="font-medium">Roles & Permissions</h1>
			</header>
			<RolePermissions />
		</>
	);
}
