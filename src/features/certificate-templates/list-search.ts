import { CREATED_FILTER_OPTION, CREATED_RANGES, createdRangeParams, widestRange } from "@/lib/created-range";
import type { ActiveFilter, FilterGroup, RemoteFilterOption } from "@/lib/filters";
import { filterId, filterLabel } from "@/lib/filters";
import { DEFAULT_PAGE_SIZE, isPageSize, type PageSize } from "@/lib/pagination";
import type { CertificateTemplate, TemplateListSearch, TemplateSort } from "./schemas";

const DEFAULT_SORT: TemplateSort = "-createdAt";
const DESIGN_FILTER_LABEL = "Design Template";

/** A design the "Design Template" filter can pick. */
export type DesignChoice = { id: string; name: string };

/** Query params for `GET /v1/certificate-templates`. */
export type TemplateListParams = {
	limit: number;
	offset: number;
	sort: TemplateSort;
	search?: string;
	createdAtFrom?: string;
	createdAtTo?: string;
	designId?: string[];
	designIdNot?: string[];
};

export type ResolvedTemplateListSearch = TemplateListSearch & {
	page: number;
	pageSize: PageSize;
	sort: TemplateSort;
};

export function resolveTemplateListSearch(search: TemplateListSearch): ResolvedTemplateListSearch {
	return {
		...search,
		page: search.page ?? 1,
		pageSize: isPageSize(search.pageSize) ? search.pageSize : DEFAULT_PAGE_SIZE,
		sort: search.sort ?? DEFAULT_SORT,
	};
}

export function toTemplateListParams(search: ResolvedTemplateListSearch, today: Date): TemplateListParams {
	return {
		limit: search.pageSize,
		offset: (search.page - 1) * search.pageSize,
		sort: search.sort,
		search: search.search,
		...createdRangeParams(search, today),
		designId: search.designId,
		designIdNot: search.designIdNot,
	};
}

/** Filter menu; "Design Template" lists the workspace's designs by name. */
export function templateFilters(designs: readonly DesignChoice[]): FilterGroup<CertificateTemplate>[] {
	const designOption: RemoteFilterOption = {
		kind: "remote",
		label: DESIGN_FILTER_LABEL,
		values: [...new Set(designs.map((d) => d.name))],
	};
	return [{ options: [CREATED_FILTER_OPTION, designOption] }];
}

function chip(option: RemoteFilterOption, operator: "is" | "isNot", values: readonly string[]): ActiveFilter<CertificateTemplate> {
	return { id: filterId(undefined, option.label), label: filterLabel(undefined, option.label), option, operator, values };
}

/** The filter chips the URL describes (design ids shown by name). */
export function templateFiltersFromSearch(
	search: TemplateListSearch,
	designs: readonly DesignChoice[],
): ActiveFilter<CertificateTemplate>[] {
	const [, designOption] = templateFilters(designs)[0]?.options ?? [];
	const chips: ActiveFilter<CertificateTemplate>[] = [];
	const created = search.created ?? search.createdNot;
	if (created) {
		chips.push(chip(CREATED_FILTER_OPTION, search.created ? "is" : "isNot", [CREATED_RANGES[created].label]));
	}
	const ids = search.designId ?? search.designIdNot;
	if (ids && designOption?.kind === "remote") {
		const names = [...new Set(designs.filter((d) => ids.includes(d.id)).map((d) => d.name))];
		chips.push(chip(designOption, search.designId ? "is" : "isNot", names.length > 0 ? names : ["Unknown design"]));
	}
	return chips;
}

type FilterSearch = Pick<TemplateListSearch, "created" | "createdNot" | "designId" | "designIdNot">;

/** URL search params for a set of filter chips (design names map back to every design with that name). */
export function searchFromTemplateFilters(
	filters: readonly ActiveFilter<CertificateTemplate>[],
	designs: readonly DesignChoice[],
): FilterSearch {
	const search: FilterSearch = {};
	for (const filter of filters) {
		const isNot = filter.operator === "isNot";
		if (filter.option.label === CREATED_FILTER_OPTION.label) {
			const range = widestRange(filter.values);
			if (range) search[isNot ? "createdNot" : "created"] = range;
		} else if (filter.option.label === DESIGN_FILTER_LABEL) {
			const ids = designs.filter((d) => filter.values.includes(d.name)).map((d) => d.id);
			if (ids.length > 0) search[isNot ? "designIdNot" : "designId"] = ids;
		}
	}
	return search;
}
