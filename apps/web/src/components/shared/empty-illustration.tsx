import type { LucideIcon } from "lucide-react";

type EmptyIllustrationProps = { icon: LucideIcon };

/** stacked-card artwork for empty states, with the given icon on the front card */
export function EmptyIllustration({ icon: Icon }: EmptyIllustrationProps) {
	return (
		<div aria-hidden className="relative flex flex-col items-center">
			<div className="absolute top-6 -left-4 h-24 w-40 rounded-[40%] bg-primary/15" />
			<div className="relative h-32 w-36">
				<div className="absolute inset-y-1 left-0 w-28 -rotate-6 rounded-xl border bg-primary/30 shadow-sm" />
				<div className="absolute inset-y-0 right-0 flex w-28 items-center justify-center rounded-xl border bg-background shadow-sm">
					<Icon className="size-10 text-primary/60" strokeWidth={1.25} />
				</div>
			</div>
			<div className="mt-4 h-1.5 w-28 rounded-full bg-primary/30" />
		</div>
	);
}
