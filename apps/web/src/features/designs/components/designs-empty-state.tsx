import { ImageIcon, PlusIcon } from "lucide-react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { CreateDesignButton } from "@/features/designs/components/create-design-button";

export function DesignsEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center">
			<EmptyIllustration icon={ImageIcon} />
			<div className="flex max-w-lg flex-col gap-2">
				<h2 className="text-xl font-semibold">You have no design templates yet</h2>
				<p className="text-sm text-muted-foreground">
					A design template is the layout your certificates are rendered from. Start blank or
					customize one from the gallery.
				</p>
			</div>
			<CreateDesignButton variant="outline">
				<PlusIcon /> Create Design Template
			</CreateDesignButton>
		</div>
	);
}
