import { BadgeCheckIcon, FileImageIcon, FileTextIcon } from "lucide-react";
import { IssuerMark } from "@/components/shared/issuer-mark";
import type { Branding } from "@/features/workspace-settings/api/branding";
import { readableOn } from "@/lib/color";

type BrandingPreviewProps = Branding & { issuerName: string };

/** a small mock of the public certificate page (`features/verify`) with the draft branding applied */
export function BrandingPreview({ issuerName, logo, color }: BrandingPreviewProps) {
	return (
		<figure aria-label="Preview of your certificate page" className="flex flex-col gap-2">
			<div className="overflow-hidden rounded-xl border bg-background shadow-sm">
				<div className="flex h-14 items-center gap-3 border-b px-4 text-sm">
					<IssuerMark name={issuerName} logoUrl={logo?.url ?? null} color={color} />
				</div>
				<div className="flex flex-col gap-4 p-5">
					<div className="aspect-[1.414] w-full rounded-lg border bg-muted/40" />
					<span className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300">
						<BadgeCheckIcon className="size-3.5" /> Verified certificate
					</span>
					<span className="font-medium">Johnathan Alexander</span>
					<div className="flex flex-wrap gap-2">
						<span
							className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium"
							// dynamic: brand colour with a readable label
							style={{ backgroundColor: color, color: readableOn(color) }}
						>
							<FileTextIcon className="size-3.5" /> Download PDF
						</span>
						<span className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium">
							<FileImageIcon className="size-3.5" /> Download image
						</span>
					</div>
				</div>
			</div>
			<figcaption className="text-center text-xs text-muted-foreground">
				How recipients see your certificate page
			</figcaption>
		</figure>
	);
}
