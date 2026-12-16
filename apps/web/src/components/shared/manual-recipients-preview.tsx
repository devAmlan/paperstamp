import { CheckIcon, PlusIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const ROWS = [
	{ id: "a", initials: "AK", avatarClass: "bg-primary/15 text-primary" },
	{ id: "b", initials: "MR", avatarClass: "bg-success/20 text-success" },
	{ id: "c", initials: "JS", avatarClass: "bg-warning/25 text-foreground/70" },
] as const;

type ManualRecipientsPreviewProps = { className?: string };

/** Decorative preview of adding recipients by hand: a short checked list. */
export function ManualRecipientsPreview({ className }: ManualRecipientsPreviewProps) {
	return (
		<div aria-hidden className={cn("flex flex-col bg-warning/15 pt-8 text-[10px]", className)}>
			<div className="flex items-center justify-between px-4 pb-2">
				<span className="text-muted-foreground">
					<span className="font-semibold text-foreground">10</span> recipients
				</span>
				<span className="flex items-center gap-0.5 rounded-sm bg-foreground/80 px-1.5 py-0.5 text-background">
					<PlusIcon className="size-2.5" />
					Add Recipient
				</span>
			</div>
			{ROWS.map((row) => (
				<div key={row.id} className="flex items-center gap-3 border-warning/30 border-t px-4 py-2">
					<span className="flex size-3.5 shrink-0 items-center justify-center rounded-[3px] bg-foreground/60 text-background">
						<CheckIcon className="size-2.5" strokeWidth={3} />
					</span>
					<span
						className={cn(
							"flex size-6 shrink-0 items-center justify-center rounded-full font-semibold text-[9px]",
							row.avatarClass,
						)}
					>
						{row.initials}
					</span>
					<span className="h-1.5 flex-1 rounded-full bg-warning/40" />
					<span className="h-1.5 w-6 rounded-full bg-warning/40" />
					<span className="h-1.5 w-6 rounded-full bg-warning/40" />
				</div>
			))}
		</div>
	);
}
