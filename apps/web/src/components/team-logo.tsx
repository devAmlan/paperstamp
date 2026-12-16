import { AwardIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type TeamLogoProps = {
	/** the workspace's uploaded logo; none = a placeholder icon */
	logoUrl: string | null;
	className?: string;
	/** for the placeholder only, e.g. its background */
	placeholderClassName?: string;
};

/** a workspace's logo in a small square; decorative, its name is always next to it */
export function TeamLogo({ logoUrl, className, placeholderClassName }: TeamLogoProps) {
	return (
		<div
			className={cn(
				"flex aspect-square shrink-0 items-center justify-center overflow-hidden",
				className,
				// on white: most logos are made for light pages
				logoUrl ? "bg-paper p-0.5" : placeholderClassName,
			)}
		>
			{logoUrl ? <img src={logoUrl} alt="" className="size-full object-contain" /> : <AwardIcon />}
		</div>
	);
}
