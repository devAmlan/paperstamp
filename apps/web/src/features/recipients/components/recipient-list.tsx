import { useQuery } from "@tanstack/react-query";
import { ResourceList } from "@/components/shared/resource-list";
import { type TemplateListParams, templateListQueryOptions } from "@/features/certificate-templates";
import { recipientListQueryOptions } from "@/features/recipients/api/recipient-queries";
import { RecipientTable, RecipientTableSkeleton } from "@/features/recipients/components/recipient-table";
import { RecipientsEmptyState } from "@/features/recipients/components/recipients-empty-state";
import {
	recipientFilters,
	recipientFiltersFromSearch,
	resolveRecipientListSearch,
	searchFromRecipientFilters,
	toRecipientListParams,
} from "@/features/recipients/list-search";
import { RECIPIENT_SORT_LABELS, RECIPIENT_SORTS, type RecipientListSearch } from "@/features/recipients/schemas";
import { useSession } from "@/hooks/use-session";

const SORT_OPTIONS = RECIPIENT_SORTS.map((value) => ({ value, label: RECIPIENT_SORT_LABELS[value] }));
/** templates for the "Certificate Template" filter (100 is the API's largest page) */
const TEMPLATE_CHOICES: TemplateListParams = { limit: 100, offset: 0, sort: "name" };

type RecipientListProps = {
	/** URL search params of `/recipients` */
	search: RecipientListSearch;
	/** replaces the URL search params */
	onSearchChange: (search: RecipientListSearch) => void;
};

export function RecipientList({ search, onSearchChange }: RecipientListProps) {
	const { activeWorkspace } = useSession();
	const resolved = resolveRecipientListSearch(search);
	const params = toRecipientListParams(resolved, new Date());
	const recipients = useQuery(recipientListQueryOptions(activeWorkspace.id, params));
	const templates = useQuery(templateListQueryOptions(activeWorkspace.id, TEMPLATE_CHOICES));
	const templateChoices = templates.data?.data.map((t) => ({ id: t.id, name: t.name })) ?? [];

	if (recipients.isError) {
		return (
			<div role="alert" className="flex flex-col items-center gap-3 p-24 text-center text-sm text-muted-foreground">
				Couldn't load your recipients.
				<button type="button" className="underline" onClick={() => void recipients.refetch()}>
					Try again
				</button>
			</div>
		);
	}

	const total = recipients.data?.pagination.total ?? 0;

	// any change other than paging goes back to the first page
	function update(changes: RecipientListSearch) {
		onSearchChange({ ...search, page: undefined, ...changes });
	}

	return (
		<ResourceList
			noun="recipient"
			filters={recipientFilters(templateChoices)}
			items={recipients.data?.data ?? []}
			remote={{
				total,
				isPending: recipients.isPending,
				isFetching: recipients.isPlaceholderData,
				activeFilters: recipientFiltersFromSearch(search, templateChoices),
				onActiveFiltersChange: (filters) =>
					update({
						templateId: undefined,
						templateIdNot: undefined,
						created: undefined,
						createdNot: undefined,
						...searchFromRecipientFilters(filters, templateChoices),
					}),
				sortOptions: SORT_OPTIONS,
				sort: resolved.sort,
				onSortChange: (sort) => {
					const next = RECIPIENT_SORTS.find((value) => value === sort);
					if (next) update({ sort: next });
				},
				search: resolved.search ?? "",
				onSearchChange: (value) => update({ search: value || undefined }),
				page: resolved.page,
				pageSize: resolved.pageSize,
				onPageChange: (page) => onSearchChange({ ...search, page }),
				onPageSizeChange: (pageSize) => update({ pageSize }),
			}}
			renderTable={(items) => <RecipientTable recipients={items} total={total} params={params} />}
			tableSkeleton={<RecipientTableSkeleton />}
			emptyState={<RecipientsEmptyState />}
		/>
	);
}
