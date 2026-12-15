import { ImageOffIcon } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type CertificateImageProps = {
	src: string;
	alt: string;
	/** width / height of the page, for the placeholder while it renders (A4 landscape by default) */
	aspectRatio?: string;
	className?: string;
	/** for the image itself, e.g. to limit its height */
	imageClassName?: string;
};

/** A server-rendered certificate image, with a skeleton while it renders and a message if it fails. */
export function CertificateImage({
	src,
	alt,
	aspectRatio = "1123 / 794",
	className,
	imageClassName,
}: CertificateImageProps) {
	const [state, setState] = useState<"loading" | "loaded" | "failed">("loading");
	return (
		// no context menu or drag-out on the preview, so "Save image as…" isn't one click away
		<div className={cn("relative select-none", className)} onContextMenu={(e) => e.preventDefault()}>
			{state === "loading" && <Skeleton className="w-full rounded-md" style={{ aspectRatio }} />}
			{state === "failed" ? (
				<div
					role="alert"
					style={{ aspectRatio }}
					className="flex w-full flex-col items-center justify-center gap-2 rounded-md border text-sm text-muted-foreground"
				>
					<ImageOffIcon className="size-8" /> Couldn't render the certificate.
				</div>
			) : (
				<img
					src={src}
					alt={alt}
					onLoad={() => setState("loaded")}
					onError={() => setState("failed")}
					draggable={false}
					className={state === "loaded" ? cn("w-full rounded-md border shadow-sm", imageClassName) : "hidden"}
				/>
			)}
		</div>
	);
}
