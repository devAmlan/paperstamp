import type { QrElement } from "@/features/design-editor/editor-store";
import { QR_SOURCE_LABEL, qrDataUrl } from "@/features/design-editor/qr";
import { cn } from "@/lib/utils";

type QrCodeImageProps = { element: QrElement; className?: string };

export function QrCodeImage({ element, className }: QrCodeImageProps) {
	return (
		<img
			src={qrDataUrl(element.value, element.color)}
			alt={QR_SOURCE_LABEL[element.source]}
			draggable={false}
			className={cn("size-full [image-rendering:pixelated]", className)}
		/>
	);
}
