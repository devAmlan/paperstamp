import { ChartColumnIcon, CheckIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { AnalyticsPreview } from "@/features/analytics/components/analytics-preview";

const FEATURES = [
	{ lead: "Track how recipients engage", rest: "— from views to shares and downloads" },
	{ lead: "Compare", rest: "results across your certificate templates" },
	{ lead: "See who promotes", rest: "your certificates the most and where" },
];

type AnalyticsEmptyStateProps = {
	action: ReactNode;
};

export function AnalyticsEmptyState({ action }: AnalyticsEmptyStateProps) {
	return (
		<Card className="min-h-full">
			<CardContent className="flex flex-1 flex-col items-center justify-center gap-12 py-12 lg:flex-row lg:gap-16">
				<div className="flex max-w-lg flex-col items-start gap-5">
					<Badge variant="outline">
						<ChartColumnIcon /> No data yet
					</Badge>
					<h2 className="text-2xl font-semibold tracking-tight">
						Your analytics will show up here
					</h2>
					<p className="text-sm text-muted-foreground">
						Issue your first certificates and we'll start tracking how recipients interact with
						them.
					</p>
					<ul className="flex flex-col gap-3 text-sm">
						{FEATURES.map((f) => (
							<li key={f.lead} className="flex gap-2">
								<CheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
								<span>
									<span className="font-semibold">{f.lead}</span> {f.rest}
								</span>
							</li>
						))}
					</ul>
					{action}
				</div>
				<AnalyticsPreview />
			</CardContent>
		</Card>
	);
}
