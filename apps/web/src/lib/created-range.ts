import { z } from "zod";
import type { RemoteFilterOption } from "@/lib/filters";

/** "Creation Date" filter choices, each covering the last `days` days including today. */
export const CREATED_RANGES = {
	today: { label: "Today", days: 1 },
	"7d": { label: "Last 7 days", days: 7 },
	"30d": { label: "Last 30 days", days: 30 },
	"12m": { label: "Last 12 months", days: 365 },
} as const;

export type CreatedRange = keyof typeof CREATED_RANGES;

/** URL search value for a range (`created` / `createdNot`); invalid values are dropped. */
export const createdRangeSchema = z.enum(["today", "7d", "30d", "12m"]);

export const CREATED_FILTER_OPTION: RemoteFilterOption = {
	kind: "remote",
	label: "Creation Date",
	values: Object.values(CREATED_RANGES).map((range) => range.label),
};

const DAY_MS = 24 * 60 * 60 * 1000;
const RANGES_WIDEST_FIRST = ["12m", "30d", "7d", "today"] as const satisfies readonly CreatedRange[];

/** `YYYY-MM-DD` (UTC) for `daysAgo` days before `today`; the API reads dates as UTC days. */
function utcDateDaysAgo(today: Date, daysAgo: number): string {
	return new Date(today.getTime() - daysAgo * DAY_MS).toISOString().slice(0, 10);
}

/**
 * API date bounds: "in the last N days" starts N-1 days ago; "not in the last N days" ends N days ago.
 */
export function createdRangeParams(
	range: { created?: CreatedRange; createdNot?: CreatedRange },
	today: Date,
): { createdAtFrom?: string; createdAtTo?: string } {
	return {
		createdAtFrom: range.created ? utcDateDaysAgo(today, CREATED_RANGES[range.created].days - 1) : undefined,
		createdAtTo: range.createdNot ? utcDateDaysAgo(today, CREATED_RANGES[range.createdNot].days) : undefined,
	};
}

/** The widest selected range: "in any of" and "in none of" nested ranges both reduce to it. */
export function widestRange(labels: readonly string[]): CreatedRange | undefined {
	return RANGES_WIDEST_FIRST.find((range) => labels.includes(CREATED_RANGES[range].label));
}
