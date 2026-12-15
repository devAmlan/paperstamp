import { useQuery } from "@tanstack/react-query";
import { useInView } from "motion/react";
import { useRef } from "react";
import { ThumbnailFallback } from "@/components/shared/thumbnail-fallback";
import { Skeleton } from "@/components/ui/skeleton";
import { DesignThumbnail, fromDesignDocument } from "@/features/design-editor";
import { designDetailQueryOptions } from "@/features/designs/api/design-queries";

type DesignCardThumbnailProps = { workspaceId: string; designId: string };

/** The design as it looks once issued. The list has no documents, so it's loaded once in view. */
export function DesignCardThumbnail({ workspaceId, designId }: DesignCardThumbnailProps) {
	const ref = useRef<HTMLDivElement>(null);
	const isInView = useInView(ref, { once: true, margin: "200px" });
	const design = useQuery({ ...designDetailQueryOptions(workspaceId, designId), enabled: isInView });

	return (
		<div ref={ref} className="size-full">
			{design.data ? (
				<DesignThumbnail document={fromDesignDocument(design.data.document)} className="p-3" />
			) : design.isError ? (
				<ThumbnailFallback />
			) : (
				<Skeleton className="size-full rounded-none" />
			)}
		</div>
	);
}
