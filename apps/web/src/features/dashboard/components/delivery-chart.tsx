import { useQuery } from "@tanstack/react-query";
import { ChartColumnIcon, SendIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { BarChartSkeleton } from "@/components/shared/bar-chart-skeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
	type ChartConfig,
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
} from "@/components/ui/chart";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { useSession } from "@/hooks/use-session";
import { dashboardStatsQueryOptions } from "@/lib/workspace";

const chartConfig = {
	issued: { label: "Issued", color: "var(--primary-strong)" },
	downloaded: { label: "Downloaded", color: "var(--color-emerald-500)" },
} satisfies ChartConfig;

const MONTH = new Intl.DateTimeFormat(undefined, { month: "short", timeZone: "UTC" });
const MONTH_YEAR = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
const utcDate = (isoDate: string) => new Date(`${isoDate}T00:00:00Z`);

/** Issued vs downloaded certificates per month over the last 12 months. */
export function DeliveryChart() {
	const { activeWorkspace } = useSession();
	const stats = useQuery(dashboardStatsQueryOptions(activeWorkspace.id));

	if (stats.isError) {
		return (
			<Card role="alert" className="min-h-72 items-center justify-center gap-3 text-sm text-muted-foreground">
				Couldn't load the overview.
				<Button variant="outline" size="sm" onClick={() => void stats.refetch()}>
					Try again
				</Button>
			</Card>
		);
	}
	if (stats.data?.issued === 0) return <DeliveryChartEmpty />;

	return (
		<Card className="gap-4" aria-busy={stats.isPending}>
			<CardHeader>
				<CardTitle>Delivery summary</CardTitle>
				<CardDescription>Certificates issued and downloaded by recipients, per month</CardDescription>
			</CardHeader>
			<CardContent>
				{stats.isPending ? (
					<BarChartSkeleton groups={PREVIEW_BARS} labels={PREVIEW_BARS.length} legend={2} />
				) : (
					<ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
						<BarChart data={stats.data.months} margin={{ left: -16, right: 8 }} barGap={4}>
							<CartesianGrid vertical={false} />
							<XAxis
								dataKey="periodStart"
								tickLine={false}
								axisLine={false}
								tickMargin={8}
								tickFormatter={(value: string) => MONTH.format(utcDate(value))}
							/>
							<YAxis tickLine={false} axisLine={false} allowDecimals={false} width={48} />
							<ChartTooltip
								cursor={false}
								content={
									<ChartTooltipContent
										labelFormatter={(_label, payload) => {
											const periodStart = payload?.[0]?.payload?.periodStart;
											return typeof periodStart === "string" ? MONTH_YEAR.format(utcDate(periodStart)) : "";
										}}
									/>
								}
							/>
							<ChartLegend content={<ChartLegendContent />} />
							<Bar dataKey="issued" fill="var(--color-issued)" radius={[4, 4, 0, 0]} maxBarSize={28} />
							<Bar dataKey="downloaded" fill="var(--color-downloaded)" radius={[4, 4, 0, 0]} maxBarSize={28} />
						</BarChart>
					</ChartContainer>
				)}
			</CardContent>
		</Card>
	);
}

// decorative bar heights (%) for the skeleton and the empty-state preview: issued, downloaded
const PREVIEW_BARS: ReadonlyArray<readonly [number, number]> = [
	[28, 18], [36, 24], [32, 26], [48, 30], [44, 36], [58, 40],
	[52, 44], [66, 50], [60, 52], [74, 58], [70, 62], [84, 68],
];

function lastTwelveMonths() {
	const now = new Date();
	return Array.from({ length: 12 }, (_, i) =>
		MONTH.format(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + i, 1))),
	);
}

/** Faded preview of the chart, with a call to issue the first certificates. */
function DeliveryChartEmpty() {
	const months = lastTwelveMonths();
	return (
		<Card className="relative min-h-80 overflow-hidden p-0">
			<div aria-hidden className="pointer-events-none absolute inset-0 flex flex-col px-6 pt-10 pb-4 select-none">
				<div className="relative flex flex-1 items-end gap-2 border-b border-dashed sm:gap-3">
					<div className="absolute inset-x-0 top-1/3 border-t border-dashed" />
					<div className="absolute inset-x-0 top-2/3 border-t border-dashed" />
					{PREVIEW_BARS.map(([issued, downloaded], i) => (
						<div key={months[i]} className="flex h-full flex-1 items-end justify-center gap-1">
							<div className="w-full max-w-5 rounded-t-sm bg-primary/30" style={{ height: `${issued}%` }} />
							<div className="w-full max-w-5 rounded-t-sm bg-emerald-500/10" style={{ height: `${downloaded}%` }} />
						</div>
					))}
				</div>
				<div className="flex gap-2 pt-2 text-[11px] text-muted-foreground/50 sm:gap-3">
					{months.map((m) => (
						<span key={m} className="flex-1 text-center">
							{m}
						</span>
					))}
				</div>
			</div>
			<div className="absolute inset-0 bg-gradient-to-b from-card/60 via-card/85 to-card/60" />

			<div className="relative flex min-h-80 flex-col items-center justify-center gap-4 p-6 text-center">
				<div className="flex size-12 items-center justify-center rounded-xl border bg-background shadow-sm">
					<ChartColumnIcon className="size-6 text-primary" strokeWidth={1.5} />
				</div>
				<div className="flex max-w-sm flex-col gap-1.5">
					<h3 className="font-semibold text-base">No certificates issued yet</h3>
					<p className="text-muted-foreground text-sm">
						Issue your first certificates to see how many go out and how many recipients download them, month by month.
					</p>
				</div>
				<div className="flex items-center gap-4 text-muted-foreground text-xs">
					<span className="flex items-center gap-1.5">
						<span className="size-2 rounded-full bg-primary-strong" /> Issued
					</span>
					<span className="flex items-center gap-1.5">
						<span className="size-2 rounded-full bg-emerald-500" /> Downloaded
					</span>
				</div>
				<IssueCertificatesButton>
					<SendIcon /> Issue Certificates
				</IssueCertificatesButton>
			</div>
		</Card>
	);
}
