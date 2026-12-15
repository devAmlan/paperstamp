import type { ActiveFilter, FilterGroup, RemoteFilterOption } from "@/lib/filters";
import { filterId, filterLabel } from "@/lib/filters";
import { DEFAULT_PAGE_SIZE, isPageSize, type PageSize } from "@/lib/pagination";
import {
	CREATED_FILTER_OPTION,
	CREATED_RANGES,
	createdRangeParams,
	widestRange,
} from "@/lib/created-range";
import {
	DESIGN_KIND_LABELS,
	DESIGN_KINDS,
	type DesignKind,
	type DesignListSearch,
	type DesignSort,
	type DesignSummary,
} from "./schemas";

const DEFAULT_SORT: DesignSort = "-createdAt";

const YES = "Yes";
const NO = "No";

const TYPE_OPTION: RemoteFilterOption = {
	kind: "remote",
	label: "Type",
	values: DESIGN_KINDS.map((kind) => DESIGN_KIND_LABELS[kind]),
};
const CREATED_OPTION = CREATED_FILTER_OPTION;
const USED_OPTION: RemoteFilterOption = {
	kind: "remote",
	label: "Used in Certificate Templates",
	values: [YES, NO],
};

export const DESIGN_FILTERS: FilterGroup<DesignSummary>[] = [
	{ options: [TYPE_OPTION, CREATED_OPTION, USED_OPTION] },
];

/** Query params for `GET /v1/designs`. */
export type DesignListParams = {
	limit: number;
	offset: number;
	sort: DesignSort;
	search?: string;
	kind?: DesignKind[];
	kindNot?: DesignKind[];
	createdAtFrom?: string;
	createdAtTo?: string;
	usedInTemplate?: boolean;
};

export type ResolvedDesignListSearch = DesignListSearch & {
	page: number;
	pageSize: PageSize;
	sort: DesignSort;
};

export function resolveDesignListSearch(search: DesignListSearch): ResolvedDesignListSearch {
	return {
		...search,
		page: search.page ?? 1,
		pageSize: isPageSize(search.pageSize) ? search.pageSize : DEFAULT_PAGE_SIZE,
		sort: search.sort ?? DEFAULT_SORT,
	};
}

export function toDesignListParams(search: ResolvedDesignListSearch, today: Date): DesignListParams {
	return {
		limit: search.pageSize,
		offset: (search.page - 1) * search.pageSize,
		sort: search.sort,
		search: search.search,
		kind: search.kind,
		kindNot: search.kindNot,
		...createdRangeParams(search, today),
		usedInTemplate: search.usedInTemplate,
	};
}

function activeFilter(
	option: RemoteFilterOption,
	operator: "is" | "isNot",
	values: readonly string[],
): ActiveFilter<DesignSummary> {
	return {
		id: filterId(undefined, option.label),
		label: filterLabel(undefined, option.label),
		option,
		operator,
		values,
	};
}

/** The filter chips the URL describes. */
export function designFiltersFromSearch(search: DesignListSearch): ActiveFilter<DesignSummary>[] {
	const filters: ActiveFilter<DesignSummary>[] = [];
	const kinds = search.kind ?? search.kindNot;
	if (kinds) {
		filters.push(
			activeFilter(
				TYPE_OPTION,
				search.kind ? "is" : "isNot",
				kinds.map((kind) => DESIGN_KIND_LABELS[kind]),
			),
		);
	}
	const created = search.created ?? search.createdNot;
	if (created) {
		filters.push(
			activeFilter(CREATED_OPTION, search.created ? "is" : "isNot", [CREATED_RANGES[created].label]),
		);
	}
	if (search.usedInTemplate !== undefined) {
		filters.push(activeFilter(USED_OPTION, "is", [search.usedInTemplate ? YES : NO]));
	}
	return filters;
}

type FilterSearch = Pick<
	DesignListSearch,
	"kind" | "kindNot" | "created" | "createdNot" | "usedInTemplate"
>;

/** URL search params for a set of filter chips. */
export function searchFromDesignFilters(filters: readonly ActiveFilter<DesignSummary>[]): FilterSearch {
	const search: FilterSearch = {};
	for (const filter of filters) {
		const isNot = filter.operator === "isNot";
		switch (filter.option.label) {
			case TYPE_OPTION.label: {
				const kinds = DESIGN_KINDS.filter((kind) => filter.values.includes(DESIGN_KIND_LABELS[kind]));
				if (kinds.length > 0) search[isNot ? "kindNot" : "kind"] = kinds;
				break;
			}
			case CREATED_OPTION.label: {
				const range = widestRange(filter.values);
				if (range) search[isNot ? "createdNot" : "created"] = range;
				break;
			}
			case USED_OPTION.label: {
				const hasYes = filter.values.includes(YES);
				// both or neither selected means no restriction
				if (hasYes !== filter.values.includes(NO)) search.usedInTemplate = hasYes !== isNot;
				break;
			}
		}
	}
	return search;
}
