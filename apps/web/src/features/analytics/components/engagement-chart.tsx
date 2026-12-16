import { DownloadIcon, EyeIcon, type LucideIcon, SendIcon, Share2Icon } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { BarChartSkeleton } from "@/components/shared/bar-chart-skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsMetric, AnalyticsOverview } from "@/features/analytics/api/analytics-queries";
import { cn } from "@/lib/utils";

const METRICS: { key: AnalyticsMetric; label: string; description: string; icon: LucideIcon }[] = [
	{ key: "issued", label: "Issued", description: "Certificates issued", icon: SendIcon },
	{ key: "viewed", label: "Viewed", description: "Certificates whose public page was opened", icon: EyeIcon },
	{
		key: "downloaded",
		label: "Downloaded",
		description: "Certificates downloaded from their public page",
		icon: DownloadIcon,
	},
	{ key: "shared", label: "Shared", description: "Certificates shared from their public page", icon: Share2Icon },
];

const NUMBER = new Intl.NumberFormat();
const DAY = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });
const MONTH_YEAR = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" });

const utcDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** What one bar covers, for its tooltip. */
function periodLabel(periodStart: string, interval: AnalyticsOverview["interval"]): string {
	if (interval === "month") return MONTH_YEAR.format(utcDate(periodStart));
	const day = DAY.format(utcDate(periodStart));
	return interval === "week" ? `Week of ${day}` : day;
}

function comparison(current: number, previous: number): string {
	if (previous === 0) return current === 0 ? "None in the previous period either" : "None in the previous period";
	const percent = Math.round(((current - previous) / previous) * 100);
	if (percent === 0) return "Same as the previous period";
	return `${percent > 0 ? "+" : "−"}${NUMBER.format(Math.abs(percent))}% vs the previous period`;
}

/** decorative bar heights (%) while loading: one per day of the default 30-day period */
const SKELETON_BARS = Array.from({ length: 30 }, (_, i) => [25 + ((i * 37) % 60)]);

/** The totals; picking one shows it over time. Without an overview, its numbers are skeletons. */
export function EngagementChart({ overview }: { overview: AnalyticsOverview | undefined }) {
	const [metricKey, setMetricKey] = useState<AnalyticsMetric>("issued");
	const metric = METRICS.find((m) => m.key === metricKey) ?? METRICS[0];

	return (
		<div className="flex flex-col gap-4">
			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				{METRICS.map(({ key, label, icon: Icon }) => (
					<button
						key={key}
						type="button"
						aria-pressed={key === metricKey}
						onClick={() => setMetricKey(key)}
						className={cn(
							"flex cursor-pointer flex-col gap-2 rounded-xl border bg-card p-5 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50",
							key === metricKey && "border-primary ring-1 ring-primary",
						)}
					>
						<span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
							<Icon className="size-4" aria-hidden /> {label}
						</span>
						{overview ? (
							<>
								<span className="text-2xl font-semibold">{NUMBER.format(overview.totals[key])}</span>
								<span className="text-xs text-muted-foreground">
									{comparison(overview.totals[key], overview.previous[key])}
								</span>
							</>
						) : (
							<>
								<Skeleton className="my-1 h-6 w-14" />
								<Skeleton className="my-0.5 h-3 w-40 max-w-full" />
							</>
						)}
					</button>
				))}
			</div>
			<Card>
				<CardHeader>
					<CardTitle>{metric.label} over time</CardTitle>
					<CardDescription>
						{metric.description}
						{overview && `, per ${overview.interval}`}
					</CardDescription>
				</CardHeader>
				<CardContent>
					{overview ? (
						<ChartContainer
							config={{ [metric.key]: { label: metric.label, color: "var(--primary-strong)" } }}
							className="aspect-auto h-72 w-full"
						>
							<BarChart data={overview.series} margin={{ left: -16, right: 8 }}>
								<CartesianGrid vertical={false} />
								<XAxis
									dataKey="periodStart"
									tickLine={false}
									axisLine={false}
									tickMargin={8}
									minTickGap={24}
									tickFormatter={(value: string) => (overview.interval === "month" ? MONTH : DAY).format(utcDate(value))}
								/>
								<YAxis tickLine={false} axisLine={false} allowDecimals={false} width={48} />
								<ChartTooltip
									content={
										<ChartTooltipContent
											labelFormatter={(_label, payload) => {
												const periodStart = payload?.[0]?.payload?.periodStart;
												return typeof periodStart === "string" ? periodLabel(periodStart, overview.interval) : "";
											}}
										/>
									}
								/>
								<Bar dataKey={metric.key} fill="var(--primary-strong)" radius={[4, 4, 0, 0]} maxBarSize={24} />
							</BarChart>
						</ChartContainer>
					) : (
						<BarChartSkeleton groups={SKELETON_BARS} labels={10} />
					)}
				</CardContent>
			</Card>
		</div>
	);
}
