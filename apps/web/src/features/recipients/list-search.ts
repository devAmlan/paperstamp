import { CREATED_FILTER_OPTION, CREATED_RANGES, createdRangeParams, widestRange } from "@/lib/created-range";
import type { ActiveFilter, FilterGroup, RemoteFilterOption } from "@/lib/filters";
import { filterId, filterLabel } from "@/lib/filters";
import { DEFAULT_PAGE_SIZE, isPageSize, type PageSize } from "@/lib/pagination";
import type { Recipient, RecipientListSearch, RecipientSort } from "./schemas";

const DEFAULT_SORT: RecipientSort = "-createdAt";
const TEMPLATE_FILTER = "Certificate Template";
/** when the recipient was added (their first certificate) */
const CREATED_OPTION: RemoteFilterOption = { ...CREATED_FILTER_OPTION, label: "Created At" };

/** Query params for `GET /v1/recipients`. */
export type RecipientListParams = {
	limit: number;
	offset: number;
	sort: RecipientSort;
	search?: string;
	certificateTemplateId?: string[];
	certificateTemplateIdNot?: string[];
	createdAtFrom?: string;
	createdAtTo?: string;
};

export type ResolvedRecipientListSearch = RecipientListSearch & { page: number; pageSize: PageSize; sort: RecipientSort };

export type TemplateChoice = { id: string; name: string };

export function resolveRecipientListSearch(search: RecipientListSearch): ResolvedRecipientListSearch {
	return {
		...search,
		page: search.page ?? 1,
		pageSize: isPageSize(search.pageSize) ? search.pageSize : DEFAULT_PAGE_SIZE,
		sort: search.sort ?? DEFAULT_SORT,
	};
}

export function toRecipientListParams(search: ResolvedRecipientListSearch, today: Date): RecipientListParams {
	return {
		limit: search.pageSize,
		offset: (search.page - 1) * search.pageSize,
		sort: search.sort,
		search: search.search,
		certificateTemplateId: search.templateId,
		certificateTemplateIdNot: search.templateIdNot,
		...createdRangeParams(search, today),
	};
}

/** "Certificate Template" matches recipients with a certificate from it; "Created At" is when they were added. */
export function recipientFilters(templates: readonly TemplateChoice[]): FilterGroup<Recipient>[] {
	return [
		{
			options: [
				{ kind: "remote", label: TEMPLATE_FILTER, values: [...new Set(templates.map((t) => t.name))] },
				CREATED_OPTION,
			],
		},
	];
}

function chip(option: RemoteFilterOption, operator: "is" | "isNot", values: readonly string[]): ActiveFilter<Recipient> {
	return { id: filterId(undefined, option.label), label: filterLabel(undefined, option.label), option, operator, values };
}

/** The filter chips the URL describes (template ids shown by name). */
export function recipientFiltersFromSearch(
	search: RecipientListSearch,
	templates: readonly TemplateChoice[],
): ActiveFilter<Recipient>[] {
	const chips: ActiveFilter<Recipient>[] = [];
	const templateIds = search.templateId ?? search.templateIdNot;
	if (templateIds) {
		const option: RemoteFilterOption = { kind: "remote", label: TEMPLATE_FILTER, values: templates.map((t) => t.name) };
		const names = [...new Set(templates.filter((t) => templateIds.includes(t.id)).map((t) => t.name))];
		chips.push(chip(option, search.templateId ? "is" : "isNot", names.length > 0 ? names : ["Unknown template"]));
	}
	const created = search.created ?? search.createdNot;
	if (created) chips.push(chip(CREATED_OPTION, search.created ? "is" : "isNot", [CREATED_RANGES[created].label]));
	return chips;
}

type FilterSearch = Pick<RecipientListSearch, "templateId" | "templateIdNot" | "created" | "createdNot">;

export function searchFromRecipientFilters(
	filters: readonly ActiveFilter<Recipient>[],
	templates: readonly TemplateChoice[],
): FilterSearch {
	const search: FilterSearch = {};
	for (const filter of filters) {
		const isNot = filter.operator === "isNot";
		if (filter.option.label === TEMPLATE_FILTER) {
			const ids = templates.filter((t) => filter.values.includes(t.name)).map((t) => t.id);
			if (ids.length > 0) search[isNot ? "templateIdNot" : "templateId"] = ids;
		} else if (filter.option.label === CREATED_OPTION.label) {
			const range = widestRange(filter.values);
			if (range) search[isNot ? "createdNot" : "created"] = range;
		}
	}
	return search;
}
