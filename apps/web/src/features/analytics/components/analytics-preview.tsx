import { cn } from "@/lib/utils";

const BREAKDOWN = [
	{ label: "Download", value: 25, color: "bg-blue-500", stroke: "stroke-blue-500" },
	{ label: "LinkedIn", value: 40, color: "bg-yellow-400", stroke: "stroke-yellow-400" },
	{ label: "Twitter", value: 10, color: "bg-green-500", stroke: "stroke-green-500" },
	{ label: "Facebook", value: 25, color: "bg-purple-300", stroke: "stroke-purple-300" },
];

const PROMOTERS = [
	{ name: "Daniel Lee", views: 185 },
	{ name: "Jennifer Smith", views: 134 },
];

const BARS = ["h-14", "h-12", "h-10", "h-6", "h-4"];

const tile = "rounded-xl border bg-card p-3 shadow-sm";

// Decorative mock of the analytics dashboard; hidden from assistive tech.
export function AnalyticsPreview() {
	const segments = BREAKDOWN.map((b, i) => ({
		...b,
		offset: BREAKDOWN.slice(0, i).reduce((sum, s) => sum + s.value, 0),
	}));

	return (
		<div aria-hidden className="grid w-full max-w-md shrink-0 grid-cols-5 gap-3 text-[0.625rem]">
			<div className={cn(tile, "col-span-3")}>
				<p className="mb-3 text-xs font-medium">Recipient Engagement Breakdown</p>
				<div className="grid grid-cols-2 gap-x-6 gap-y-3">
					{BREAKDOWN.map((b) => (
						<div key={b.label} className="flex flex-col gap-1">
							<span className="flex items-center gap-1.5 text-muted-foreground">
								<span className={cn("size-2 rounded-xs", b.color)} />
								{b.label}
							</span>
							<span className="text-base">{b.value}%</span>
						</div>
					))}
				</div>
			</div>

			<div className={cn(tile, "col-span-2 flex flex-col items-center justify-center gap-3")}>
				<svg viewBox="0 0 42 42" className="size-16 -rotate-90">
					<title>Engagement breakdown</title>
					{segments.map((s) => (
						<circle
							key={s.label}
							cx="21"
							cy="21"
							r="15.9155"
							fill="none"
							strokeWidth="10"
							className={s.stroke}
							strokeDasharray={`${s.value} ${100 - s.value}`}
							strokeDashoffset={-s.offset}
						/>
					))}
				</svg>
				<div className="flex w-full flex-col gap-1">
					<span className="h-1 rounded-full bg-muted" />
					<span className="h-1 w-2/3 rounded-full bg-muted" />
				</div>
			</div>

			<div className={cn(tile, "col-span-2 flex flex-col justify-end gap-3")}>
				<div className="flex items-end gap-1">
					{BARS.map((h) => (
						<span key={h} className={cn("w-2 rounded-t-xs bg-blue-500", h)} />
					))}
				</div>
				<div className="flex flex-col gap-1">
					<span className="h-1 rounded-full bg-muted" />
					<span className="h-1 w-1/2 rounded-full bg-muted" />
				</div>
			</div>

			<div className={cn(tile, "col-span-3")}>
				<p className="mb-2 text-xs font-medium">Top Promoters</p>
				<div className="grid grid-cols-[1fr_auto_auto] gap-x-3 gap-y-2">
					<span className="font-medium">Name</span>
					<span className="font-medium">Views</span>
					<span className="font-medium">Channels</span>
					{PROMOTERS.map((p) => (
						<div key={p.name} className="contents">
							<span>{p.name}</span>
							<span>{p.views}</span>
							<span className="flex items-center gap-1">
								<span className="size-2 rounded-xs bg-blue-500" />
								<span className="size-2 rounded-xs bg-blue-300" />
								<span className="size-2 rounded-xs bg-muted-foreground/40" />
							</span>
						</div>
					))}
				</div>
			</div>
		</div>
	);
}
