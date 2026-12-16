import { useState } from "react";
import { DesignPageView } from "@/features/design-editor/components/design-page-view";
import { type EditorDocument, pagePixels } from "@/features/design-editor/design-document";
import { resolvePlaceholders, samplePreviewData, usedAttributes } from "@/features/design-editor/preview-data";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

type DesignThumbnailProps = {
	document: EditorDocument;
	/** the page is fitted inside this box */
	className?: string;
};

/** a design as it looks once issued, with sample values, fitted to its box */
export function DesignThumbnail({ document, className }: DesignThumbnailProps) {
	const page = pagePixels(document.paper, document.orientation);
	const { activeWorkspace } = useSession();
	// sampled once: some samples (the certificate code) are random
	const [data] = useState(() =>
		samplePreviewData(usedAttributes(document.elements, document.customAttributes), activeWorkspace),
	);

	return (
		<div className={cn("flex size-full items-center justify-center [container-type:size]", className)}>
			<DesignPageView
				elements={resolvePlaceholders(document, data)}
				page={page}
				className="border shadow-sm"
				// dynamic: largest size that fits the box at the page's aspect ratio
				width={`min(100cqw, calc(100cqh * ${page.width / page.height}))`}
			/>
		</div>
	);
}
