import type { PageSize } from "@/features/design-editor/editor-store";

/** an element's unrotated box in page px */
export type Box = { id: string; x: number; y: number; width: number; height: number; rotation: number };

/** equal space between neighbours, measured along `axis`; `at` is its place on the other one */
export type Gap = { axis: "x" | "y"; from: number; to: number; at: number };

/** where a dragged element lines up, in page px, and with what */
export type Guides = {
	x: number | null;
	y: number | null;
	ids: readonly string[];
	isOnPageLine: boolean;
	gaps: readonly Gap[];
};

export const NO_GUIDES: Guides = { x: null, y: null, ids: [], isOnPageLine: false, gaps: [] };

type Line = { at: number; isCenter: boolean; id: string | null };

/** start, centre and end of a span; only the centre if it's rotated, as its edges aren't straight lines then */
function linesOf(start: number, size: number, isRotated: boolean, id: string | null): Line[] {
	const center = { at: start + size / 2, isCenter: true, id };
	if (isRotated) return [center];
	return [center, { at: start, isCenter: false, id }, { at: start + size, isCenter: false, id }];
}

/** the smallest shift that lines up a centre with a centre, or an edge with an edge */
function snapAxis(own: Line[], targets: Line[], reach: number): { shift: number; at: number | null } {
	let best: { shift: number; at: number | null } = { shift: 0, at: null };
	let distance = reach;
	for (const target of targets) {
		for (const line of own) {
			const shift = target.at - line.at;
			const isCloser = best.at === null ? Math.abs(shift) <= distance : Math.abs(shift) < distance;
			if (line.isCenter !== target.isCenter || !isCloser) continue;
			best = { shift, at: target.at };
			distance = Math.abs(shift);
		}
	}
	return best;
}

const isRotated = (box: Box) => box.rotation % 180 !== 0;

/** the lines of the page and the other elements: columns at an x, rows at a y */
function targetLines(others: readonly Box[], page: PageSize): { columns: Line[]; rows: Line[] } {
	return {
		columns: [
			...linesOf(0, page.width, false, null),
			...others.flatMap((o) => linesOf(o.x, o.width, isRotated(o), o.id)),
		],
		rows: [
			...linesOf(0, page.height, false, null),
			...others.flatMap((o) => linesOf(o.y, o.height, isRotated(o), o.id)),
		],
	};
}

function guidesAt(x: number | null, y: number | null, { columns, rows }: { columns: Line[]; rows: Line[] }): Guides {
	const isOn = (line: Line, at: number | null) => at !== null && Math.abs(line.at - at) < 0.5;
	const lines = [...columns.filter((line) => isOn(line, x)), ...rows.filter((line) => isOn(line, y))];
	return {
		x,
		y,
		ids: lines.flatMap((line) => line.id ?? []),
		isOnPageLine: lines.some((line) => line.id === null),
		gaps: [],
	};
}

type Span = { start: number; end: number };
type Spacing = { start: number; gaps: Span[] };

/** places for `own` that leave equal space to its neighbours in the same row or column */
function equalSpacings(own: Span, others: readonly Span[], reach: number): Spacing[] {
	const size = own.end - own.start;
	const before = others.filter((o) => o.end <= own.start + reach).sort((a, b) => b.end - a.end);
	const after = others.filter((o) => o.start >= own.end - reach).sort((a, b) => a.start - b.start);
	const [previous] = before;
	const [next] = after;
	const spacings: Spacing[] = [];
	if (previous && next && next.start - previous.end > size) {
		const start = (previous.end + next.start - size) / 2;
		spacings.push({
			start,
			gaps: [
				{ start: previous.end, end: start },
				{ start: start + size, end: next.start },
			],
		});
	}
	// the same space as between the two elements before it, or after it
	const beforePrevious = previous && before.find((o) => o.end < previous.start);
	if (previous && beforePrevious) {
		const start = previous.end + (previous.start - beforePrevious.end);
		spacings.push({
			start,
			gaps: [
				{ start: beforePrevious.end, end: previous.start },
				{ start: previous.end, end: start },
			],
		});
	}
	const afterNext = next && after.find((o) => o.start > next.end);
	if (next && afterNext) {
		const start = next.start - (afterNext.start - next.end) - size;
		spacings.push({
			start,
			gaps: [
				{ start: start + size, end: next.start },
				{ start: next.end, end: afterNext.start },
			],
		});
	}
	return spacings;
}

/** Evens out the space along one axis, unless the box is already held by a guide there. */
function snapSpacing(
	axis: "x" | "y",
	box: Box,
	others: readonly Box[],
	reach: number,
	isHeld: boolean,
): { start: number; gaps: Gap[] } {
	const spanOf = (b: Box, along: "x" | "y"): Span =>
		along === "x" ? { start: b.x, end: b.x + b.width } : { start: b.y, end: b.y + b.height };
	const own = spanOf(box, axis);
	if (isRotated(box)) return { start: own.start, gaps: [] };
	const across = spanOf(box, axis === "x" ? "y" : "x");
	const neighbours = others.filter((o) => {
		const other = spanOf(o, axis === "x" ? "y" : "x");
		return !isRotated(o) && other.start < across.end && other.end > across.start;
	});
	const [nearest] = equalSpacings(own, neighbours.map((o) => spanOf(o, axis)), reach)
		.filter((spacing) => Math.abs(spacing.start - own.start) <= (isHeld ? 0.5 : reach))
		.sort((a, b) => Math.abs(a.start - own.start) - Math.abs(b.start - own.start));
	if (!nearest) return { start: own.start, gaps: [] };
	const at = (across.start + across.end) / 2;
	return {
		start: isHeld ? own.start : nearest.start,
		gaps: nearest.gaps.map((gap) => ({ axis, from: gap.start, to: gap.end, at })),
	};
}

/**
 * Moves a dragged box onto the nearest line of the page or another element, or to where it's
 * evenly spaced, if that's within `reach`.
 */
export function snapMove(
	box: Box,
	others: readonly Box[],
	page: PageSize,
	reach: number,
): { x: number; y: number; guides: Guides } {
	const lines = targetLines(others, page);
	const x = snapAxis(linesOf(box.x, box.width, isRotated(box), null), lines.columns, reach);
	const y = snapAxis(linesOf(box.y, box.height, isRotated(box), null), lines.rows, reach);
	const aligned = { ...box, x: box.x + x.shift, y: box.y + y.shift };
	const column = snapSpacing("y", aligned, others, reach, y.at !== null);
	const row = snapSpacing("x", { ...aligned, y: column.start }, others, reach, x.at !== null);
	return {
		x: row.start,
		y: column.start,
		guides: { ...guidesAt(x.at, y.at, lines), gaps: [...column.gaps, ...row.gaps] },
	};
}

/**
 * How far a corner being resized is from the nearest line. Only one direction: proportions are
 * kept, so the other one follows.
 */
export function snapCorner(
	corner: { x: number; y: number },
	others: readonly Box[],
	page: PageSize,
	reach: number,
): { dx: number; dy: number; guides: Guides } {
	const lines = targetLines(others, page);
	// an edge may stop at a centre line too
	const own = (at: number): Line[] => [
		{ at, isCenter: true, id: null },
		{ at, isCenter: false, id: null },
	];
	const x = snapAxis(own(corner.x), lines.columns, reach);
	const y = snapAxis(own(corner.y), lines.rows, reach);
	const isX = x.at !== null && (y.at === null || Math.abs(x.shift) <= Math.abs(y.shift));
	return isX
		? { dx: x.shift, dy: 0, guides: guidesAt(x.at, null, lines) }
		: { dx: 0, dy: y.shift, guides: guidesAt(null, y.at, lines) };
}
