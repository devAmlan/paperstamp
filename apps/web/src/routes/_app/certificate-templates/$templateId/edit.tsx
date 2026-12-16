import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import { RouteError } from "@/components/shared/route-error";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
	templateDetailQueryOptions,
	templateOptionsQueryOptions,
} from "@/features/certificate-templates/api/template-queries";
import { TemplateForm } from "@/features/certificate-templates/components/template-form";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/certificate-templates/$templateId/edit")({
	loader: async ({ context: { queryClient }, params }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		if (!workspace) throw notFound();
		try {
			await Promise.all([
				queryClient.ensureQueryData(templateDetailQueryOptions(workspace.id, params.templateId)),
				queryClient.ensureQueryData(templateOptionsQueryOptions),
			]);
		} catch (error) {
			// 404: missing, deleted or in another workspace; 400: not a UUID
			if (isApiError(error, 404) || isApiError(error, 400)) throw notFound();
			throw error;
		}
	},
	component: EditTemplatePage,
	errorComponent: RouteError,
	notFoundComponent: TemplateNotFound,
});

function EditTemplatePage() {
	const { templateId } = Route.useParams();
	const { activeWorkspace } = useSession();
	const { data: template } = useSuspenseQuery(templateDetailQueryOptions(activeWorkspace.id, templateId));

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/certificate-templates" />}>
					<ArrowLeftIcon /> Back
				</Button>
				<Separator orientation="vertical" className="h-4" />
				<span className="truncate font-medium">Edit {template.name}</span>
			</header>
			{/* keyed so switching templates resets the form */}
			<TemplateForm key={template.id} template={template} />
		</>
	);
}

function TemplateNotFound() {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
			<p className="text-muted-foreground">This certificate template doesn't exist.</p>
			<Button variant="outline" nativeButton={false} render={<Link to="/certificate-templates" />}>
				Back to Certificate Templates
			</Button>
		</div>
	);
}
