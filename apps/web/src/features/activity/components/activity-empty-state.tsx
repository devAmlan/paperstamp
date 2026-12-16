import { BadgeCheckIcon, ClockIcon, PlusIcon, SendIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { cn } from "@/lib/utils";

/** faded sample rows hinting at what the feed will hold */
const SAMPLE_ROWS: { icon: ReactNode; iconClass: string; width: string }[] = [
	{ icon: <ClockIcon />, iconClass: "bg-warning/15 text-warning", width: "w-56" },
	{ icon: <BadgeCheckIcon />, iconClass: "bg-success/15 text-success", width: "w-44" },
	{ icon: <SendIcon />, iconClass: "bg-primary/30 text-primary", width: "w-64" },
];

/** Recent Activity before anything has happened in the workspace. */
export function ActivityEmptyState() {
	return (
		<div className="grid items-center gap-8 px-6 py-8 md:grid-cols-[1fr_minmax(0,22rem)] md:px-10">
			<div className="flex flex-col items-start gap-3">
				<h3 className="font-semibold">No activity yet</h3>
				<p className="max-w-md text-sm text-muted-foreground">
					Certificates your team issues and approvals waiting for you will show up here, so you can approve or follow up straight away.
				</p>
				<IssueCertificatesButton variant="outline" className="mt-1">
					<PlusIcon /> Issue Certificates
				</IssueCertificatesButton>
			</div>
			<ul
				aria-hidden
				className="flex flex-col gap-3 mask-b-from-40% select-none max-md:hidden"
			>
				{SAMPLE_ROWS.map((row) => (
					<li
						key={row.width}
						className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2.5 shadow-xs"
					>
						<span
							className={cn(
								"flex size-7 shrink-0 items-center justify-center rounded-full [&_svg]:size-3.5",
								row.iconClass,
							)}
						>
							{row.icon}
						</span>
						<span className="flex flex-1 flex-col gap-1.5">
							<span className={cn("h-2 max-w-full rounded-full bg-muted-foreground/20", row.width)} />
							<span className="h-1.5 w-20 rounded-full bg-muted-foreground/10" />
						</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/** example entries for the full-page preview: what each kind of activity will look like */
const PREVIEW_ENTRIES: { icon: ReactNode; iconClass: string; text: ReactNode; when: string; hasActions?: boolean }[] = [
	{
		icon: <SendIcon />,
		iconClass: "bg-primary/30 text-primary",
		text: (
			<>
				<strong className="font-medium">You</strong> issued 24 certificates
			</>
		),
		when: "Just now",
	},
	{
		icon: <ClockIcon />,
		iconClass: "bg-warning/15 text-warning",
		text: (
			<>
				<strong className="font-medium">A teammate</strong> sent 12 certificates for approval
			</>
		),
		when: "2h ago",
		hasActions: true,
	},
	{
		icon: <BadgeCheckIcon />,
		iconClass: "bg-success/15 text-success",
		text: (
			<>
				<strong className="font-medium">You</strong> approved 12 certificates
			</>
		),
		when: "Yesterday",
	},
];

/** The Activity page before anything has happened in the workspace. */
export function ActivityPageEmptyState() {
	return (
		<div className="flex flex-col items-center gap-10 px-6 py-16 text-center">
			<ul
				aria-hidden
				className="flex w-full max-w-md flex-col gap-2.5 text-left mask-b-from-30% select-none"
			>
				{PREVIEW_ENTRIES.map((entry, i) => (
					<li
						key={entry.when}
						className={cn(
							"flex items-center gap-3 rounded-xl border bg-background px-3.5 py-3 shadow-xs",
							i === 1 && "translate-x-3",
						)}
					>
						<span
							className={cn(
								"flex size-8 shrink-0 items-center justify-center rounded-full [&_svg]:size-4",
								entry.iconClass,
							)}
						>
							{entry.icon}
						</span>
						<span className="flex min-w-0 flex-1 flex-col gap-0.5">
							<span className="truncate text-sm">{entry.text}</span>
							<span className="text-xs text-muted-foreground">{entry.when}</span>
						</span>
						{entry.hasActions && (
							<span className="flex shrink-0 gap-1.5">
								<span className="rounded-md border px-2 py-1 text-[10px] font-semibold text-muted-foreground uppercase">
									Reject
								</span>
								<span className="rounded-md bg-primary px-2 py-1 text-[10px] font-semibold text-primary-foreground uppercase">
									Approve
								</span>
							</span>
						)}
					</li>
				))}
			</ul>
			<div className="flex max-w-md flex-col items-center gap-2">
				<h2 className="text-xl font-semibold">No activity yet</h2>
				<p className="text-sm text-muted-foreground">
					Everything your team does with certificates lands here: what your team issues and batches
					waiting for your approval. You can approve or reject right from the feed.
				</p>
			</div>
			<IssueCertificatesButton>
				<PlusIcon /> Issue Certificates
			</IssueCertificatesButton>
		</div>
	);
}
