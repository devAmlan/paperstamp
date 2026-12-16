import { createFileRoute } from "@tanstack/react-router";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { AccountSettings } from "@/features/account/components/account-settings";

export const Route = createFileRoute("/settings/account")({ component: AccountSettingsPage });

function AccountSettingsPage() {
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger className="md:hidden" />
				<Separator orientation="vertical" className="h-4 md:hidden" />
				<h1 className="font-medium">Account</h1>
			</header>
			<AccountSettings />
		</>
	);
}
