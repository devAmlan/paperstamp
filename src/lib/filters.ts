export type FilterOperator = "is" | "isNot";

export type AppliedValueFilter = { operator: FilterOperator; values: readonly string[] };

/** pick from the distinct values found in the items (e.g. template names) */
export type ValueFilterOption<T> = {
	kind: "values";
	label: string;
	getValues: (item: T) => readonly string[];
};

/** pick from a fixed list of choices (e.g. Draft / Issued / Expired) */
export type ChoiceFilterOption<T> = {
	kind: "choice";
	label: string;
	choices: readonly { label: string; matches: (item: T) => boolean }[];
};

/** pick from a fixed list of labels that the server filters on; nothing is matched client-side */
export type RemoteFilterOption = {
	kind: "remote";
	label: string;
	values: readonly string[];
};

const DAY_MS = 24 * 60 * 60 * 1000;

function isWithinPastDays(date: Date | undefined, days: number): boolean {
	if (!date) return false;
	const age = Date.now() - date.getTime();
	return age >= 0 && age < days * DAY_MS;
}

/** "Today / Last 7 days / …" choices for a past date, e.g. Creation Date */
export function pastDateFilter<T>(label: string, getDate: (item: T) => Date | undefined): ChoiceFilterOption<T> {
	return {
		kind: "choice",
		label,
		choices: [
			{ label: "Today", matches: (item) => isWithinPastDays(getDate(item), 1) },
			{ label: "Last 7 days", matches: (item) => isWithinPastDays(getDate(item), 7) },
			{ label: "Last 30 days", matches: (item) => isWithinPastDays(getDate(item), 30) },
			{ label: "Last 12 months", matches: (item) => isWithinPastDays(getDate(item), 365) },
		],
	};
}

export type FilterableOption<T> = ValueFilterOption<T> | ChoiceFilterOption<T> | RemoteFilterOption;

export type FilterGroup<T> = { label?: string; options: readonly FilterableOption<T>[] };

export type ActiveFilter<T> = {
	id: string;
	/** e.g. "Certificate Status" */
	label: string;
	option: FilterableOption<T>;
} & AppliedValueFilter;

export function filterId(groupLabel: string | undefined, optionLabel: string): string {
	return `${groupLabel ?? ""}/${optionLabel}`;
}

/** chip text, e.g. "Certificate Template Name" */
export function filterLabel(groupLabel: string | undefined, optionLabel: string): string {
	return groupLabel ? `${groupLabel} ${optionLabel}` : optionLabel;
}

/** the labels shown as checkboxes in the filter popover */
export function filterValues<T>(option: FilterableOption<T>, items: readonly T[]): string[] {
	switch (option.kind) {
		case "values":
			return [...new Set(items.flatMap((item) => option.getValues(item)))];
		case "choice":
			return option.choices.map((c) => c.label);
		case "remote":
			return [...option.values];
		default: {
			const unreachable: never = option;
			return unreachable;
		}
	}
}

function hasSelectedValue<T>(item: T, option: FilterableOption<T>, values: readonly string[]): boolean {
	switch (option.kind) {
		case "values":
			return option.getValues(item).some((v) => values.includes(v));
		case "choice":
			return option.choices.some((c) => values.includes(c.label) && c.matches(item));
		case "remote":
			// already applied by the server
			return true;
		default: {
			const unreachable: never = option;
			return unreachable;
		}
	}
}

export function matchesFilters<T>(item: T, filters: readonly ActiveFilter<T>[]): boolean {
	return filters.every(
		(f) =>
			f.values.length === 0 ||
			f.option.kind === "remote" ||
			hasSelectedValue(item, f.option, f.values) === (f.operator === "is"),
	);
}
