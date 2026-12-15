import type { Gap, Guides } from "@/features/design-editor/alignment";
import { pageUnit } from "@/features/design-editor/element-style";

type AlignmentGuidesProps = { guides: Guides; pageWidth: number };

/** lines where the dragged element lines up, and the size of equal gaps around it */
export function AlignmentGuides({ guides, pageWidth }: AlignmentGuidesProps) {
	const u = pageUnit(pageWidth);
	return (
		<div aria-hidden className="pointer-events-none absolute inset-0">
			{/* dynamic: positions in page units */}
			{guides.x !== null && (
				<div className="absolute inset-y-0 w-px -translate-x-1/2 bg-destructive" style={{ left: u(guides.x) }} />
			)}
			{guides.y !== null && (
				<div className="absolute inset-x-0 h-px -translate-y-1/2 bg-destructive" style={{ top: u(guides.y) }} />
			)}
			{guides.gaps.map((gap) => (
				<GapMeasure key={`${gap.axis}${gap.from}`} gap={gap} u={u} />
			))}
		</div>
	);
}

function GapMeasure({ gap, u }: { gap: Gap; u: (n: number) => string }) {
	const size = gap.to - gap.from;
	const isRow = gap.axis === "x";
	return (
		<div
			className={
				isRow
					? "absolute flex h-2 -translate-y-1/2 items-center justify-center border-x border-destructive"
					: "absolute flex w-2 -translate-x-1/2 items-center justify-center border-y border-destructive"
			}
			style={
				isRow
					? { left: u(gap.from), top: u(gap.at), width: u(size) }
					: { top: u(gap.from), left: u(gap.at), height: u(size) }
			}
		>
			<div className={isRow ? "absolute inset-x-0 h-px bg-destructive" : "absolute inset-y-0 w-px bg-destructive"} />
			<span className="relative rounded-sm bg-destructive px-1 text-[10px] leading-4 font-medium text-white">
				{Math.round(size)}
			</span>
		</div>
	);
}
