import { useQuery } from "@tanstack/react-query";
import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { type AnalyticsSearch, toAnalyticsParams } from "@/features/analytics/analytics-search";
import { analyticsOverviewQueryOptions } from "@/features/analytics/api/analytics-queries";
import {
	ChannelBreakdown,
	ExpiringSoon,
	TemplateBreakdown,
	TopRecipients,
} from "@/features/analytics/components/analytics-breakdowns";
import { AnalyticsEmptyState } from "@/features/analytics/components/analytics-empty-state";
import { AnalyticsFilters } from "@/features/analytics/components/analytics-filters";
import { EngagementChart } from "@/features/analytics/components/engagement-chart";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

type AnalyticsProps = {
	/** URL search params of `/analytics` */
	search: AnalyticsSearch;
	onSearchChange: (search: AnalyticsSearch) => void;
};

export function Analytics({ search, onSearchChange }: AnalyticsProps) {
	const { activeWorkspace } = useSession();
	const overview = useQuery(analyticsOverviewQueryOptions(activeWorkspace.id, toAnalyticsParams(search, new Date())));

	if (overview.data && !overview.data.hasIssued) {
		return (
			<AnalyticsEmptyState
				action={
					<IssueCertificatesButton>
						<PlusIcon /> Issue Certificates
					</IssueCertificatesButton>
				}
			/>
		);
	}

	return (
		<div className="flex flex-col gap-4">
			<AnalyticsFilters search={search} onSearchChange={onSearchChange} />
			{overview.isError ? (
				<Card role="alert" className="min-h-72 items-center justify-center gap-3 text-muted-foreground">
					Couldn't load the analytics.
					<Button variant="outline" size="sm" onClick={() => void overview.refetch()}>
						Try again
					</Button>
				</Card>
			) : (
				<div
					aria-busy={overview.isPending || overview.isPlaceholderData}
					className={cn("flex flex-col gap-4 transition-opacity", overview.isPlaceholderData && "opacity-60")}
				>
					<EngagementChart overview={overview.data} />
					<div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
						<TemplateBreakdown templates={overview.data?.templates} />
						<ChannelBreakdown channels={overview.data?.channels} />
						<TopRecipients topRecipients={overview.data?.topRecipients} />
						<ExpiringSoon expiring={overview.data?.expiring} />
					</div>
				</div>
			)}
		</div>
	);
}
