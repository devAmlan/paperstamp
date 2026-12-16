import { ImageIcon } from "lucide-react";

/** fills a thumbnail's box when there's no picture to show */
export function ThumbnailFallback() {
	return (
		<div className="flex size-full flex-col items-center justify-center gap-2 text-xs text-muted-foreground">
			<ImageIcon className="size-8 opacity-50" strokeWidth={1.25} />
			No preview
		</div>
	);
}
