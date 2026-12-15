import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, EyeIcon, InfoIcon, SendIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";
import { type DashboardStats, dashboardStatsQueryOptions } from "@/lib/workspace";

// ponytail: Email opened comes back once it's tracked
const STATS: {
	key: keyof Pick<DashboardStats, "issued" | "viewed" | "downloaded">;
	label: string;
	hint: string;
	icon: ReactNode;
	iconClass: string;
}[] = [
	{
		key: "issued",
		label: "Issued",
		hint: "Number of credentials successfully issued in the selected period",
		icon: <SendIcon />,
		iconClass: "text-primary",
	},
	{
		key: "viewed",
		label: "Viewed",
		hint: "Certificates whose verification page was opened (each counted once)",
		icon: <EyeIcon />,
		iconClass: "text-blue-500",
	},
	{
		key: "downloaded",
		label: "Downloaded",
		hint: "Certificates recipients downloaded from their verification page (each counted once)",
		icon: <DownloadIcon />,
		iconClass: "text-emerald-500",
	},
];

const NUMBER = new Intl.NumberFormat();

export function CertificateStats() {
	const { activeWorkspace } = useSession();
	const stats = useQuery(dashboardStatsQueryOptions(activeWorkspace.id));

	return (
		<div className="flex flex-col gap-4">
			{STATS.map((s) => (
				<div key={s.key} className="flex flex-col gap-2 rounded-xl border bg-card p-5">
					<div className="flex items-center justify-between gap-2">
						<span className="flex items-center gap-2 font-mono text-xs font-medium tracking-wide uppercase">
							<span className={cn("[&_svg]:size-4", s.iconClass)}>{s.icon}</span>
							{s.label}
						</span>
						<Tooltip>
							<TooltipTrigger render={<InfoIcon className="size-4 text-muted-foreground" aria-label={s.hint} />} />
							<TooltipContent>{s.hint}</TooltipContent>
						</Tooltip>
					</div>
					<span className="flex items-baseline gap-2">
						{stats.isPending ? (
							// sized by hidden digits, so the label next to it keeps its baseline
							<Skeleton className="text-2xl font-semibold tabular-nums">
								<span className="invisible">000</span>
							</Skeleton>
						) : (
							<span className="text-2xl font-semibold tabular-nums">
								{stats.isError ? "—" : NUMBER.format(stats.data[s.key])}
							</span>
						)}
						<span className="font-mono text-xs text-muted-foreground">last 12 months</span>
					</span>
					{s.key !== "issued" && stats.isPending && <Skeleton className="my-0.5 h-3 w-40" />}
					{s.key !== "issued" && stats.data && stats.data.issued > 0 && (
						<span className="text-xs text-muted-foreground">
							{Math.round((stats.data[s.key] / stats.data.issued) * 100)}% of issued certificates
						</span>
					)}
				</div>
			))}
		</div>
	);
}
