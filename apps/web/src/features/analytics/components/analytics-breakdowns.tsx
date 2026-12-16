import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AnalyticsOverview } from "@/features/analytics/api/analytics-queries";
import { CHANNEL_LABELS } from "@/lib/engagement-channels";
import { cn } from "@/lib/utils";

const NUMBER = new Intl.NumberFormat();

/** The part of the overview a card shows; undefined while it loads, which shows skeletons. */
type BreakdownProps<K extends keyof AnalyticsOverview> = { [Key in K]: AnalyticsOverview[Key] | undefined };

const SKELETON_ROWS = 5;
/** one bar per channel, most used first */
const SKELETON_CHANNELS = ["w-full", "w-3/4", "w-1/2", "w-2/5", "w-1/4"];

/** Table rows while loading; one class per column, for its width and side. */
function SkeletonRows({ columns }: { columns: readonly string[] }) {
	return Array.from({ length: SKELETON_ROWS }, (_, row) => (
		<TableRow key={row}>
			{columns.map((className, column) => (
				<TableCell key={column}>
					<Skeleton className={cn("my-0.5 h-4", className)} />
				</TableCell>
			))}
		</TableRow>
	));
}

type BreakdownCardProps = {
	title: string;
	description: string;
	/** shown instead of the children when there's nothing to list */
	emptyText?: string;
	children: ReactNode;
};

function BreakdownCard({ title, description, emptyText, children }: BreakdownCardProps) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>{description}</CardDescription>
			</CardHeader>
			<CardContent>
				{emptyText ? <p className="py-8 text-center text-muted-foreground">{emptyText}</p> : children}
			</CardContent>
		</Card>
	);
}

export function TemplateBreakdown({ templates }: BreakdownProps<"templates">) {
	return (
		<BreakdownCard
			title="Certificate templates"
			description="The 10 most viewed"
			emptyText={templates?.length === 0 ? "Nothing happened in this period" : undefined}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Template</TableHead>
						<TableHead className="text-right">Issued</TableHead>
						<TableHead className="text-right">Viewed</TableHead>
						<TableHead className="text-right">Downloaded</TableHead>
						<TableHead className="text-right">Shared</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{!templates && (
						<SkeletonRows columns={["w-40", "ml-auto w-6", "ml-auto w-6", "ml-auto w-6", "ml-auto w-6"]} />
					)}
					{templates?.map((t) => (
						<TableRow key={t.id}>
							<TableCell className="max-w-56 truncate font-medium" title={t.name}>
								{t.name}
							</TableCell>
							<TableCell className="text-right tabular-nums">{NUMBER.format(t.issued)}</TableCell>
							<TableCell className="text-right tabular-nums">{NUMBER.format(t.viewed)}</TableCell>
							<TableCell className="text-right tabular-nums">{NUMBER.format(t.downloaded)}</TableCell>
							<TableCell className="text-right tabular-nums">{NUMBER.format(t.shared)}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</BreakdownCard>
	);
}

export function ChannelBreakdown({ channels }: BreakdownProps<"channels">) {
	const most = Math.max(1, ...(channels ?? []).map((c) => c.count));
	return (
		<BreakdownCard
			title="How people engage"
			description="Every download and share"
			emptyText={channels?.length === 0 ? "No downloads or shares in this period" : undefined}
		>
			<ul className="flex flex-col gap-4">
				{!channels &&
					SKELETON_CHANNELS.map((width) => (
						<li key={width} className="flex flex-col gap-1.5">
							<span className="flex justify-between gap-2">
								<Skeleton className="my-0.5 h-4 w-28" />
								<Skeleton className="my-0.5 h-4 w-6" />
							</span>
							<Skeleton className={cn("h-2 rounded-l-none rounded-r-sm", width)} />
						</li>
					))}
				{channels?.map(({ channel, count }) => (
					<li key={channel} className="flex flex-col gap-1.5">
						<span className="flex justify-between gap-2">
							{CHANNEL_LABELS[channel]}
							<span className="font-medium tabular-nums">{NUMBER.format(count)}</span>
						</span>
						<span className="h-2 rounded-r-sm bg-primary-strong" style={{ width: `${(count / most) * 100}%` }} aria-hidden />
					</li>
				))}
			</ul>
		</BreakdownCard>
	);
}

export function TopRecipients({ topRecipients }: BreakdownProps<"topRecipients">) {
	return (
		<BreakdownCard
			title="Top recipients"
			description="Whose certificates are viewed the most, and where they're shared"
			emptyText={topRecipients?.length === 0 ? "No views or shares in this period" : undefined}
		>
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>Recipient</TableHead>
						<TableHead>Shared on</TableHead>
						<TableHead className="text-right">Views</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{!topRecipients && <SkeletonRows columns={["w-32", "w-40", "ml-auto w-6"]} />}
					{topRecipients?.map((r) => (
						<TableRow key={r.id}>
							<TableCell className="max-w-56 truncate font-medium">
								<Link to="/recipients/$recipientId" params={{ recipientId: r.id }} className="hover:underline">
									{r.name}
								</Link>
							</TableCell>
							<TableCell className="whitespace-normal text-muted-foreground">
								{r.channels.map((channel) => CHANNEL_LABELS[channel]).join(", ") || "—"}
							</TableCell>
							<TableCell className="text-right tabular-nums">{NUMBER.format(r.views)}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</BreakdownCard>
	);
}

export function ExpiringSoon({ expiring }: BreakdownProps<"expiring">) {
	const rows = [
		{ label: "Within 30 days", count: expiring?.in30Days },
		{ label: "Within 60 days", count: expiring?.in60Days },
		{ label: "Within 90 days", count: expiring?.in90Days },
	];
	return (
		<BreakdownCard title="Expiring soon" description="Valid certificates, counted from today">
			<dl className="flex flex-col divide-y">
				{rows.map((row) => (
					<div key={row.label} className="flex items-center justify-between gap-2 py-3">
						<dt>{row.label}</dt>
						<dd className="text-lg font-semibold tabular-nums">
							{row.count === undefined ? <Skeleton className="my-1 h-5 w-6" /> : NUMBER.format(row.count)}
						</dd>
					</div>
				))}
			</dl>
		</BreakdownCard>
	);
}
