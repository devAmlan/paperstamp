import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CertificateLightbox } from "@/components/shared/certificate-lightbox";
import { Button } from "@/components/ui/button";
import { DesignPageView } from "@/features/design-editor/components/design-page-view";
import { DesignThumbnail } from "@/features/design-editor/components/design-thumbnail";
import { fromDesignDocument, pagePixels } from "@/features/design-editor/design-document";
import { resolvePlaceholders, samplePreviewData, usedAttributes } from "@/features/design-editor/preview-data";
import { useSession } from "@/hooks/use-session";
import type { GalleryTemplate } from "@/features/design-editor/schemas";

type GalleryTemplateCardProps = { template: GalleryTemplate };

/** live thumbnail of a gallery template; Customize opens the editor with it, Preview enlarges it */
export function GalleryTemplateCard({ template }: GalleryTemplateCardProps) {
	const document = fromDesignDocument(template.document);
	const { activeWorkspace } = useSession();
	// sampled once: some samples (the certificate code) are random
	const [previewData] = useState(() =>
		samplePreviewData(usedAttributes(document.elements, document.customAttributes), activeWorkspace),
	);

	return (
		<figure className="flex flex-col gap-2">
			<div className="group relative aspect-[4/3] overflow-hidden rounded-xl border bg-muted/30">
				<DesignThumbnail document={document} className="p-4" />
				<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55 opacity-0 backdrop-blur-[2px] transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 [&>*]:w-36">
					<Button
						nativeButton={false}
						render={<Link to="/designs/create" search={{ galleryTemplateId: template.id }} />}
						aria-label={`Customize ${template.name}`}
					>
						Customize
					</Button>
					<CertificateLightbox
						title={`Preview of ${template.name}`}
						trigger={
							<Button
								variant="outline"
								aria-label={`Preview ${template.name}`}
								className="border-white/50! bg-transparent! text-white! hover:bg-white/15!"
							>
								Preview
							</Button>
						}
					>
						<DesignPageView
							elements={resolvePlaceholders(document, previewData)}
							page={pagePixels(document.paper, document.orientation)}
							className="shadow-md"
						/>
					</CertificateLightbox>
				</div>
			</div>
			<figcaption className="truncate text-sm font-medium">{template.name}</figcaption>
		</figure>
	);
}
