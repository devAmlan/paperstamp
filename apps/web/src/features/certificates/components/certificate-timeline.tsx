import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelativeTime } from "@/lib/format-date";

type TimelineItemProps = {
	icon: LucideIcon;
	occurredAt: Date;
	/** e.g. who did it, shown next to the time */
	by?: string;
	children: ReactNode;
};

/** One entry of a certificate's history or engagement. */
export function TimelineItem({ icon: Icon, occurredAt, by, children }: TimelineItemProps) {
	return (
		<li className="flex gap-3">
			<span
				aria-hidden
				className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"
			>
				<Icon className="size-4" />
			</span>
			<div className="flex min-w-0 flex-col gap-0.5 text-sm break-words">
				{children}
				<p className="text-xs text-muted-foreground">
					{by && `${by} · `}
					<time dateTime={occurredAt.toISOString()} title={occurredAt.toLocaleString()}>
						{formatRelativeTime(occurredAt)}
					</time>
				</p>
			</div>
		</li>
	);
}

export function TimelineSkeleton() {
	return (
		<div className="flex flex-col gap-5" aria-busy>
			{["w-40", "w-32", "w-44"].map((width) => (
				<div key={width} className="flex gap-3">
					<Skeleton className="size-8 shrink-0 rounded-full" />
					<div className="flex flex-col gap-0.5">
						<Skeleton className={`my-0.5 h-4 ${width}`} />
						<Skeleton className="my-0.5 h-3 w-24" />
					</div>
				</div>
			))}
		</div>
	);
}

export function TimelineError({ message, onRetry }: { message: string; onRetry: () => void }) {
	return (
		<div role="alert" className="flex flex-col items-start gap-3 text-sm text-muted-foreground">
			{message}
			<Button variant="outline" size="sm" onClick={onRetry}>
				Try again
			</Button>
		</div>
	);
}
