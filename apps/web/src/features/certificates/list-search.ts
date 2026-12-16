import type { ActiveFilter, FilterGroup, RemoteFilterOption } from "@/lib/filters";
import { filterId, filterLabel } from "@/lib/filters";
import { DEFAULT_PAGE_SIZE, isPageSize, type PageSize } from "@/lib/pagination";
import type { IssuedCertificate } from "@/lib/certificate-types";
import {
	CERTIFICATE_STATUS_LABELS,
	CERTIFICATE_STATUSES,
	type CertificateAttribute,
	type CertificateListSearch,
	type CertificateSort,
	type CertificateStatusValue,
} from "./schemas";

const DEFAULT_SORT: CertificateSort = "-createdAt";
const TEMPLATE_FILTER = "Certificate Template";
const STATUS_FILTER = "Status";

/** Query params for `GET /v1/certificates`. */
export type CertificateListParams = {
	limit: number;
	offset: number;
	sort: CertificateSort;
	search?: string;
	certificateTemplateId?: string[];
	certificateTemplateIdNot?: string[];
	status?: CertificateStatusValue[];
	statusNot?: CertificateStatusValue[];
	issueDateFrom?: string;
	issueDateTo?: string;
	attribute?: Record<string, string[]>;
	attributeNot?: Record<string, string[]>;
};

export type ResolvedCertificateListSearch = CertificateListSearch & {
	page: number;
	pageSize: PageSize;
	sort: CertificateSort;
};

export type TemplateChoice = { id: string; name: string };

export function resolveCertificateListSearch(search: CertificateListSearch): ResolvedCertificateListSearch {
	return {
		...search,
		page: search.page ?? 1,
		pageSize: isPageSize(search.pageSize) ? search.pageSize : DEFAULT_PAGE_SIZE,
		sort: search.sort ?? DEFAULT_SORT,
	};
}

export function toCertificateListParams(search: ResolvedCertificateListSearch): CertificateListParams {
	return {
		limit: search.pageSize,
		offset: (search.page - 1) * search.pageSize,
		sort: search.sort,
		search: search.search,
		certificateTemplateId: search.templateId,
		certificateTemplateIdNot: search.templateIdNot,
		status: search.status,
		statusNot: search.statusNot,
		issueDateFrom: search.issueDateFrom,
		issueDateTo: search.issueDateTo,
		attribute: search.attribute,
		attributeNot: search.attributeNot,
	};
}

/**
 * Custom attributes offered as filters (e.g. College), with the values certificates have for them.
 * Ones whose label would clash with a built-in filter (or each other) are left out.
 */
function filterableAttributes(attributes: readonly CertificateAttribute[]): CertificateAttribute[] {
	const taken = new Set([TEMPLATE_FILTER, STATUS_FILTER]);
	return attributes.filter((a) => {
		if (taken.has(a.label) || a.values.length === 0) return false;
		taken.add(a.label);
		return true;
	});
}

/** Template and status, then one filter per custom attribute the certificates have values for. */
export function certificateFilters(
	templates: readonly TemplateChoice[],
	attributes: readonly CertificateAttribute[] = [],
): FilterGroup<IssuedCertificate>[] {
	return [
		{
			options: [
				{ kind: "remote", label: TEMPLATE_FILTER, values: [...new Set(templates.map((t) => t.name))] },
				{ kind: "remote", label: STATUS_FILTER, values: CERTIFICATE_STATUSES.map((s) => CERTIFICATE_STATUS_LABELS[s]) },
				...filterableAttributes(attributes).map(
					(a): RemoteFilterOption => ({ kind: "remote", label: a.label, values: a.values }),
				),
			],
		},
	];
}

function chip(
	label: string,
	values: readonly string[],
	operator: "is" | "isNot",
	all: readonly string[],
): ActiveFilter<IssuedCertificate> {
	const option: RemoteFilterOption = { kind: "remote", label, values: all };
	return { id: filterId(undefined, label), label: filterLabel(undefined, label), option, operator, values };
}

/** The filter chips the URL describes (template ids shown by name, attributes by label). */
export function certificateFiltersFromSearch(
	search: CertificateListSearch,
	templates: readonly TemplateChoice[],
	attributes: readonly CertificateAttribute[] = [],
): ActiveFilter<IssuedCertificate>[] {
	const chips: ActiveFilter<IssuedCertificate>[] = [];
	const templateIds = search.templateId ?? search.templateIdNot;
	if (templateIds) {
		const names = [...new Set(templates.filter((t) => templateIds.includes(t.id)).map((t) => t.name))];
		chips.push(
			chip(
				TEMPLATE_FILTER,
				names.length > 0 ? names : ["Unknown template"],
				search.templateId ? "is" : "isNot",
				templates.map((t) => t.name),
			),
		);
	}
	const statuses = search.status ?? search.statusNot;
	if (statuses) {
		chips.push(
			chip(
				STATUS_FILTER,
				statuses.map((s) => CERTIFICATE_STATUS_LABELS[s]),
				search.status ? "is" : "isNot",
				CERTIFICATE_STATUSES.map((s) => CERTIFICATE_STATUS_LABELS[s]),
			),
		);
	}
	for (const attribute of filterableAttributes(attributes)) {
		const values = search.attribute?.[attribute.placeholder] ?? search.attributeNot?.[attribute.placeholder];
		if (!values) continue;
		const operator = search.attribute?.[attribute.placeholder] ? "is" : "isNot";
		chips.push(chip(attribute.label, values, operator, [...new Set([...attribute.values, ...values])]));
	}
	return chips;
}

type FilterSearch = Pick<
	CertificateListSearch,
	"templateId" | "templateIdNot" | "status" | "statusNot" | "attribute" | "attributeNot"
>;

export function searchFromCertificateFilters(
	filters: readonly ActiveFilter<IssuedCertificate>[],
	templates: readonly TemplateChoice[],
	attributes: readonly CertificateAttribute[] = [],
): FilterSearch {
	const search: FilterSearch = {};
	const byLabel = new Map(filterableAttributes(attributes).map((a) => [a.label, a.placeholder]));
	for (const filter of filters) {
		const isNot = filter.operator === "isNot";
		const placeholder = byLabel.get(filter.option.label);
		if (placeholder && filter.values.length > 0) {
			const key = isNot ? "attributeNot" : "attribute";
			search[key] = { ...search[key], [placeholder]: [...filter.values] };
			continue;
		}
		if (filter.option.label === TEMPLATE_FILTER) {
			const ids = templates.filter((t) => filter.values.includes(t.name)).map((t) => t.id);
			if (ids.length > 0) search[isNot ? "templateIdNot" : "templateId"] = ids;
		} else if (filter.option.label === STATUS_FILTER) {
			const statuses = CERTIFICATE_STATUSES.filter((s) => filter.values.includes(CERTIFICATE_STATUS_LABELS[s]));
			if (statuses.length > 0) search[isNot ? "statusNot" : "status"] = statuses;
		}
	}
	return search;
}
