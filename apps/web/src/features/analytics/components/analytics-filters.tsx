import { useQuery } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
	ANALYTICS_RANGES,
	type AnalyticsSearch,
	analyticsRangeSchema,
	DEFAULT_ANALYTICS_RANGE,
} from "@/features/analytics/analytics-search";
import { type TemplateListParams, templateListQueryOptions } from "@/features/certificate-templates";
import { useSession } from "@/hooks/use-session";

// ponytail: the first 100 templates by name; add search if a workspace has more
const TEMPLATE_PARAMS: TemplateListParams = { limit: 100, offset: 0, sort: "name" };
const ALL_TEMPLATES = "all";

type AnalyticsFiltersProps = {
	search: AnalyticsSearch;
	onSearchChange: (search: AnalyticsSearch) => void;
};

export function AnalyticsFilters({ search, onSearchChange }: AnalyticsFiltersProps) {
	const { activeWorkspace } = useSession();
	const templates = useQuery(templateListQueryOptions(activeWorkspace.id, TEMPLATE_PARAMS));
	const range = search.range ?? DEFAULT_ANALYTICS_RANGE;
	const selected = templates.data?.data.find((t) => t.id === search.templateId);

	return (
		<div className="flex flex-wrap gap-2">
			<Select
				value={range}
				onValueChange={(value) => onSearchChange({ ...search, range: analyticsRangeSchema.parse(value) })}
			>
				<SelectTrigger aria-label="Period" className="w-40">
					<SelectValue>{ANALYTICS_RANGES[range].label}</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{analyticsRangeSchema.options.map((option) => (
						<SelectItem key={option} value={option}>
							{ANALYTICS_RANGES[option].label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<Select
				value={search.templateId ?? ALL_TEMPLATES}
				onValueChange={(value) =>
					onSearchChange({ ...search, templateId: value === ALL_TEMPLATES ? undefined : (value ?? undefined) })
				}
			>
				<SelectTrigger aria-label="Certificate template" className="w-64">
					<SelectValue>
						{search.templateId ? (selected?.name ?? "Selected template") : "All certificate templates"}
					</SelectValue>
				</SelectTrigger>
				<SelectContent>
					<SelectItem value={ALL_TEMPLATES}>All certificate templates</SelectItem>
					{templates.data?.data.map((template) => (
						<SelectItem key={template.id} value={template.id}>
							{template.name}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</div>
	);
}
