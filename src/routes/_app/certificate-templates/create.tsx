import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import { RouteError } from "@/components/shared/route-error";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { templateOptionsQueryOptions } from "@/features/certificate-templates/api/template-queries";
import { TemplateForm } from "@/features/certificate-templates/components/template-form";
import { TemplateIntroDialog } from "@/features/certificate-templates/components/template-intro-dialog";

export const Route = createFileRoute("/_app/certificate-templates/create")({
	loader: ({ context: { queryClient } }) => queryClient.ensureQueryData(templateOptionsQueryOptions),
	errorComponent: RouteError,
	component: CreateTemplatePage,
});

function CreateTemplatePage() {
	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/dashboard" />}>
					<ArrowLeftIcon /> Back
				</Button>
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">New Certificate Template</span>
			</header>
			<TemplateForm />
			<TemplateIntroDialog />
		</>
	);
}
