import { Link } from "@tanstack/react-router";
import { AwardIcon, PlusIcon } from "lucide-react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { Button } from "@/components/ui/button";

/** shown when the workspace has no certificate templates at all (not when filters hide them) */
export function TemplatesEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center">
			<EmptyIllustration icon={AwardIcon} />
			<div className="flex max-w-lg flex-col gap-2">
				<h2 className="text-xl font-semibold">You have no certificate templates yet</h2>
				<p className="text-sm text-muted-foreground">
					A certificate template pairs one or more designs with the details of an award, like its type,
					level and skills. Create one to start issuing certificates.
				</p>
			</div>
			<Button nativeButton={false} render={<Link to="/certificate-templates/create" />}>
				<PlusIcon /> Create Certificate Template
			</Button>
		</div>
	);
}
