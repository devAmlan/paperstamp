import { useState } from "react";
import { DesignPageView } from "@/features/design-editor/components/design-page-view";
import { fromDesignDocument, pagePixels } from "@/features/design-editor/design-document";
import { resolvePlaceholders, samplePreviewData, usedAttributes } from "@/features/design-editor/preview-data";
import { useSession } from "@/hooks/use-session";
import type { DesignDocument } from "@paperstamp/shared/design-document";

type DesignDocumentPreviewProps = { document: DesignDocument; className?: string };

/** a saved design as it looks once issued, with sample values; fills its parent's width */
export function DesignDocumentPreview({ document, className }: DesignDocumentPreviewProps) {
	const editor = fromDesignDocument(document);
	const { activeWorkspace } = useSession();
	// sampled once: some samples (the certificate code) are random
	const [data] = useState(() =>
		samplePreviewData(usedAttributes(editor.elements, editor.customAttributes), activeWorkspace),
	);

	return (
		<DesignPageView
			elements={resolvePlaceholders(editor, data)}
			page={pagePixels(editor.paper, editor.orientation)}
			className={className}
		/>
	);
}
