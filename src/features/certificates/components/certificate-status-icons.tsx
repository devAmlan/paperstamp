import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { STATE, STATUS_STEPS } from "@/features/certificates/certificate-status-config";
import type { CertificateStatus } from "@/lib/certificate-types";
import { cn } from "@/lib/utils";

const TRIGGER_CLASS = "rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function CertificateStatusIcons({ status }: { status: CertificateStatus }) {
	const state = STATE[status.state];
	const StateIcon = state.icon;
	const stateLabel =
		status.state === "rejected" && status.rejectionReason ? `Rejected: ${status.rejectionReason}` : state.label;
	return (
		<div className="flex items-center gap-2">
			<Tooltip>
				<TooltipTrigger
					render={<span />}
					aria-label={stateLabel}
					className={TRIGGER_CLASS}
					tabIndex={0}
				>
					<StateIcon className={cn("size-4", state.className)} />
				</TooltipTrigger>
				<TooltipContent>{stateLabel}</TooltipContent>
			</Tooltip>
			{STATUS_STEPS.map(({ key, done, notDone, icon: Icon }) => {
				const isDone = status[key];
				const label = isDone ? done : notDone;
				return (
					<Tooltip key={key}>
						<TooltipTrigger
							render={<span />}
							aria-label={label}
							className={TRIGGER_CLASS}
							tabIndex={0}
						>
							<Icon className={cn("size-4", isDone ? "text-primary" : "text-muted-foreground/40")} />
						</TooltipTrigger>
						<TooltipContent>{label}</TooltipContent>
					</Tooltip>
				);
			})}
		</div>
	);
}

/** The state icon and one per step, while the certificate loads. */
export function CertificateStatusIconsSkeleton() {
	return (
		<div className="flex items-center gap-2">
			{Array.from({ length: 1 + STATUS_STEPS.length }, (_, i) => (
				<Skeleton key={i} className="size-4 rounded-full" />
			))}
		</div>
	);
}
