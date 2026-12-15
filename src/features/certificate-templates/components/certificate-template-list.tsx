import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CopyIcon, FilePenLineIcon, IdCardIcon, PencilIcon, PlusIcon } from "lucide-react";
import { toast } from "@/lib/toast";
import { ItemMenu } from "@/components/shared/item-menu";
import { ResourceList } from "@/components/shared/resource-list";
import { ThumbnailFallback } from "@/components/shared/thumbnail-fallback";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useCopyTemplate, useDeleteTemplate } from "@/features/certificate-templates/api/template-mutations";
import {
	templateListQueryOptions,
	templateOptionsQueryOptions,
} from "@/features/certificate-templates/api/template-queries";
import { ATTACHABLE_DESIGNS_PARAMS } from "@/features/certificate-templates/attachable-designs";
import { IssueCertificatesDialog } from "@/features/certificate-templates/components/issue-certificates-dialog";
import { TemplatesEmptyState } from "@/features/certificate-templates/components/templates-empty-state";
import { TemplatesErrorState } from "@/features/certificate-templates/components/templates-error-state";
import {
	resolveTemplateListSearch,
	searchFromTemplateFilters,
	templateFilters,
	templateFiltersFromSearch,
	toTemplateListParams,
} from "@/features/certificate-templates/list-search";
import {
	type CertificateTemplate,
	TEMPLATE_SORT_LABELS,
	TEMPLATE_SORTS,
	type TemplateListSearch,
	type TemplateOption,
} from "@/features/certificate-templates/schemas";
import { DesignCardThumbnail, designListQueryOptions } from "@/features/designs";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";

const SORT_OPTIONS = TEMPLATE_SORTS.map((value) => ({ value, label: TEMPLATE_SORT_LABELS[value] }));

const labelOf = (options: readonly TemplateOption[] | undefined, value: string) =>
	options?.find((o) => o.value === value)?.label ?? value;

type TemplateActionsProps = { template: CertificateTemplate };

function TemplateActions({ template }: TemplateActionsProps) {
	return (
		<>
			<Button
				variant="outline"
				nativeButton={false}
				render={<Link to="/certificates" search={{ templateId: [template.id] }} />}
			>
				<IdCardIcon /> View
			</Button>
			{/* ponytail: issuing is not wired to the API yet (§8) */}
			<IssueCertificatesDialog
				defaultTemplateId={template.id}
				trigger={
					<Button>
						<PlusIcon /> Issue
					</Button>
				}
			/>
		</>
	);
}

type CertificateTemplateListProps = {
	/** URL search params of `/certificate-templates` */
	search: TemplateListSearch;
	/** replaces the URL search params */
	onSearchChange: (search: TemplateListSearch) => void;
};

export function CertificateTemplateList({ search, onSearchChange }: CertificateTemplateListProps) {
	const { activeWorkspace } = useSession();
	const navigate = useNavigate();
	const resolved = resolveTemplateListSearch(search);
	const templates = useQuery(
		templateListQueryOptions(activeWorkspace.id, toTemplateListParams(resolved, new Date())),
	);
	const options = useQuery(templateOptionsQueryOptions);
	// the "Design Template" filter offers the workspace's designs by name
	const designs = useQuery(designListQueryOptions(activeWorkspace.id, ATTACHABLE_DESIGNS_PARAMS));
	const copy = useCopyTemplate(activeWorkspace.id);
	const deleteTemplate = useDeleteTemplate(activeWorkspace.id);
	// UI hint only: the server enforces who may delete (owners and admins)
	const canDelete = useCan()("certificateTemplate.delete");

	if (templates.isError) {
		return <TemplatesErrorState error={templates.error} onRetry={() => void templates.refetch()} />;
	}

	const items = templates.data?.data ?? [];
	const designChoices = designs.data?.data.map((d) => ({ id: d.id, name: d.name })) ?? [];

	// any change other than paging goes back to the first page
	function update(changes: TemplateListSearch) {
		onSearchChange({ ...search, page: undefined, ...changes });
	}

	function handleCopy(template: CertificateTemplate) {
		copy.mutate(
			{ id: template.id },
			{
				onSuccess: (created) => {
					toast.success(`Copied as “${created.name}”`, {
						action: {
							label: "Edit",
							onClick: () =>
								void navigate({
									to: "/certificate-templates/$templateId/edit",
									params: { templateId: created.id },
								}),
						},
					});
				},
				onError: (error) => {
					toast.error(isApiError(error) ? error.message : "Couldn't copy the template. Please try again.");
				},
			},
		);
	}

	function handleDelete(template: CertificateTemplate, isLastOnPage: boolean) {
		deleteTemplate.mutate(template.id, {
			onSuccess: () => {
				toast.success(`“${template.name}” was deleted`);
				if (isLastOnPage && resolved.page > 1) onSearchChange({ ...search, page: resolved.page - 1 });
			},
			onError: (error) => {
				toast.error(isApiError(error) ? error.message : "Couldn't delete the template. Please try again.");
			},
		});
	}

	function details(t: CertificateTemplate): string[] {
		return [
			t.type && labelOf(options.data?.types, t.type),
			t.level && labelOf(options.data?.levels, t.level),
			t.format && labelOf(options.data?.formats, t.format),
			t.duration && `${t.duration.value} ${labelOf(options.data?.durationUnits, t.duration.unit).toLowerCase()}`,
		].filter((value): value is string => Boolean(value));
	}

	return (
		<ResourceList
			noun="certificate template"
			filters={templateFilters(designChoices)}
			items={items}
			emptyState={<TemplatesEmptyState />}
			remote={{
				total: templates.data?.pagination.total ?? 0,
				// the cards show option labels, so wait for those too
				isPending: templates.isPending || options.isPending,
				isFetching: templates.isPlaceholderData,
				activeFilters: templateFiltersFromSearch(search, designChoices),
				onActiveFiltersChange: (filters) =>
					update({
						created: undefined,
						createdNot: undefined,
						designId: undefined,
						designIdNot: undefined,
						...searchFromTemplateFilters(filters, designChoices),
					}),
				sortOptions: SORT_OPTIONS,
				sort: resolved.sort,
				onSortChange: (sort) => {
					const next = TEMPLATE_SORTS.find((value) => value === sort);
					if (next) update({ sort: next });
				},
				search: resolved.search ?? "",
				onSearchChange: (value) => update({ search: value || undefined }),
				page: resolved.page,
				pageSize: resolved.pageSize,
				onPageChange: (page) => onSearchChange({ ...search, page }),
				onPageSizeChange: (pageSize) => update({ pageSize }),
			}}
			columns={[
				{ header: "Designs", cell: (t) => t.designs.map((d) => d.name).join(", ") },
				{ header: "Type", cell: (t) => (t.type ? labelOf(options.data?.types, t.type) : "—") },
			]}
			detailsSkeleton={
				<>
					<Skeleton className="my-0.5 h-4 w-3/5" />
					<div className="flex gap-2">
						<Skeleton className="h-5 w-16 rounded-4xl" />
						<Skeleton className="h-5 w-20 rounded-4xl" />
					</div>
				</>
			}
			renderDetails={(t) => {
				const badges = details(t);
				return (
					<>
						<p className="truncate text-sm text-muted-foreground">
							{t.designs.length === 1 ? "Design" : "Designs"}: {t.designs.map((d) => d.name).join(", ")}
						</p>
						{badges.length > 0 ? (
							<div className="flex flex-wrap items-center gap-2">
								{badges.map((b) => (
									<Badge key={b} variant="secondary">
										{b}
									</Badge>
								))}
							</div>
						) : (
							<Button
								variant="ghost"
								size="sm"
								className="-ml-2 w-fit text-primary hover:text-primary"
								nativeButton={false}
								render={<Link to="/certificate-templates/$templateId/edit" params={{ templateId: t.id }} />}
							>
								<FilePenLineIcon /> Add Details
							</Button>
						)}
					</>
				);
			}}
			renderThumbnail={(t) => {
				const [designId] = t.designIds;
				return designId ? (
					<DesignCardThumbnail workspaceId={activeWorkspace.id} designId={designId} />
				) : (
					<ThumbnailFallback />
				);
			}}
			renderNameLink={(t, name) => (
				<Link
					to="/certificate-templates/$templateId/edit"
					params={{ templateId: t.id }}
					className="hover:underline"
				>
					{name}
				</Link>
			)}
			renderActions={(t) => <TemplateActions template={t} />}
			renderMenu={(t) => (
				<ItemMenu
					noun="certificate template"
					name={t.name}
					canDelete={canDelete}
					onDelete={() => handleDelete(t, items.length === 1)}
				>
					<DropdownMenuItem
						render={<Link to="/certificate-templates/$templateId/edit" params={{ templateId: t.id }} />}
					>
						<PencilIcon /> Edit
					</DropdownMenuItem>
					<DropdownMenuItem
						disabled={copy.isPending && copy.variables?.id === t.id}
						onClick={() => handleCopy(t)}
					>
						<CopyIcon /> Copy
					</DropdownMenuItem>
				</ItemMenu>
			)}
		/>
	);
}
