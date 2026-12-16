import { useQuery } from "@tanstack/react-query";
import { RotateCwIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DesignDocumentPreview } from "@/features/design-editor";
import { designDetailQueryOptions } from "@/features/designs/api/design-queries";

type DesignPreviewProps = { workspaceId: string; designId: string };

/** loads one design and renders it; the list has no documents, so this fetches on open */
export function DesignPreview({ workspaceId, designId }: DesignPreviewProps) {
	const design = useQuery(designDetailQueryOptions(workspaceId, designId));

	if (design.isPending) {
		return <Skeleton aria-label="Loading preview" className="aspect-[210/297] w-full rounded-none" />;
	}
	if (design.isError) {
		return (
			<div
				role="alert"
				className="flex aspect-[210/297] w-full flex-col items-center justify-center gap-3 bg-background p-6 text-center text-sm text-muted-foreground"
			>
				Couldn't load this design.
				<Button variant="outline" size="sm" onClick={() => void design.refetch()}>
					<RotateCwIcon /> Try again
				</Button>
			</div>
		);
	}
	return <DesignDocumentPreview document={design.data.document} className="shadow-md" />;
}
