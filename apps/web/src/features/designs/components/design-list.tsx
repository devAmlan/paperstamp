import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { CopyIcon, EyeIcon, GlobeIcon, LockIcon, PencilIcon } from "lucide-react";
import { toast } from "@/lib/toast";
import { CertificateLightbox } from "@/components/shared/certificate-lightbox";
import { ItemMenu } from "@/components/shared/item-menu";
import { LoadingButton } from "@/components/shared/loading-button";
import { ResourceList } from "@/components/shared/resource-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
	useDeleteDesign,
	useDuplicateDesign,
	useSetDesignPrivacy,
} from "@/features/designs/api/design-mutations";
import { designListQueryOptions } from "@/features/designs/api/design-queries";
import { DesignCardThumbnail } from "@/features/designs/components/design-card-thumbnail";
import { DesignPreview } from "@/features/designs/components/design-preview";
import { DesignsEmptyState } from "@/features/designs/components/designs-empty-state";
import { DesignsErrorState } from "@/features/designs/components/designs-error-state";
import {
	DESIGN_FILTERS,
	designFiltersFromSearch,
	resolveDesignListSearch,
	searchFromDesignFilters,
	toDesignListParams,
} from "@/features/designs/list-search";
import {
	DESIGN_KIND_LABELS,
	DESIGN_SORT_LABELS,
	DESIGN_SORTS,
	type DesignListSearch,
	type DesignSummary,
} from "@/features/designs/schemas";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import type { DesignPage } from "@paperstamp/shared/design-document";

const SORT_OPTIONS = DESIGN_SORTS.map((value) => ({ value, label: DESIGN_SORT_LABELS[value] }));

function formatPage(page: DesignPage): string {
	const size = page.size === "a4" ? "A4" : "Letter";
	const orientation = page.orientation === "landscape" ? "Landscape" : "Portrait";
	return `${size} · ${orientation}`;
}

/** drafts are private designs; publishing makes them public */
function DesignStatus({ isDraft }: { isDraft: boolean }) {
	return isDraft ? (
		<Badge variant="secondary">
			<LockIcon /> Draft
		</Badge>
	) : (
		<Badge>
			<GlobeIcon /> Published
		</Badge>
	);
}

type DesignActionsProps = {
	id: string;
	isDraft: boolean;
	isPublishing: boolean;
	onPublish: () => void;
};

function DesignActions({ id, isDraft, isPublishing, onPublish }: DesignActionsProps) {
	return (
		<>
			{isDraft && (
				<LoadingButton variant="outline" isLoading={isPublishing} loadingText="Publishing…" onClick={onPublish}>
					<GlobeIcon /> Publish
				</LoadingButton>
			)}
			<Button nativeButton={false} render={<Link to="/designs/$designId" params={{ designId: id }} />}>
				<PencilIcon /> Edit
			</Button>
		</>
	);
}

type DesignListProps = {
	/** URL search params of `/designs` */
	search: DesignListSearch;
	/** replaces the URL search params */
	onSearchChange: (search: DesignListSearch) => void;
};

export function DesignList({ search, onSearchChange }: DesignListProps) {
	const { activeWorkspace, user } = useSession();
	const resolved = resolveDesignListSearch(search);
	const designs = useQuery(
		designListQueryOptions(activeWorkspace.id, toDesignListParams(resolved, new Date())),
	);
	const navigate = useNavigate();
	const setPrivacy = useSetDesignPrivacy(activeWorkspace.id);
	const duplicate = useDuplicateDesign(activeWorkspace.id);
	const deleteDesign = useDeleteDesign(activeWorkspace.id);
	const can = useCan();
	// UI hint only: the server enforces it. Your own designs, or anyone's for the owner
	const canDelete = (design: DesignSummary) =>
		can("design.deleteOthers") || (can("design.delete") && design.createdById === user.id);

	if (designs.isError) {
		return <DesignsErrorState error={designs.error} onRetry={() => void designs.refetch()} />;
	}

	const items = designs.data?.data ?? [];

	// any change other than paging goes back to the first page
	function update(changes: DesignListSearch) {
		onSearchChange({ ...search, page: undefined, ...changes });
	}

	function handleTogglePublished(design: DesignSummary) {
		setPrivacy.mutate(
			{ id: design.id, isPrivate: !design.isPrivate },
			{
				onSuccess: (updated) => {
					toast.success(
						updated.isPrivate
							? `“${updated.name}” is a draft again. Only you can see it.`
							: `“${updated.name}” is published. Your team can now see and use it.`,
					);
				},
				onError: (error) => {
					toast.error(isApiError(error) ? error.message : "Couldn't save. Please try again.");
				},
			},
		);
	}

	function handleDelete(design: DesignSummary, isLastOnPage: boolean) {
		deleteDesign.mutate(design.id, {
			onSuccess: () => {
				toast.success(`“${design.name}” was deleted`);
				// don't leave the user on a page that no longer exists
				if (isLastOnPage && resolved.page > 1) onSearchChange({ ...search, page: resolved.page - 1 });
			},
			onError: (error) => {
				toast.error(isApiError(error) ? error.message : "Couldn't delete the design. Please try again.");
			},
		});
	}

	function handleCopy(design: DesignSummary) {
		duplicate.mutate(
			{ id: design.id },
			{
				onSuccess: (copy) => {
					toast.success(`Copied as “${copy.name}”`, {
						action: {
							label: "Edit",
							onClick: () =>
								void navigate({ to: "/designs/$designId", params: { designId: copy.id } }),
						},
					});
				},
				onError: (error) => {
					toast.error(isApiError(error) ? error.message : "Couldn't copy the design. Please try again.");
				},
			},
		);
	}

	return (
		<ResourceList
			noun="design"
			filters={DESIGN_FILTERS}
			items={items}
			remote={{
				total: designs.data?.pagination.total ?? 0,
				isPending: designs.isPending,
				isFetching: designs.isPlaceholderData,
				activeFilters: designFiltersFromSearch(search),
				onActiveFiltersChange: (filters) =>
					update({
						kind: undefined,
						kindNot: undefined,
						created: undefined,
						createdNot: undefined,
						usedInTemplate: undefined,
						...searchFromDesignFilters(filters),
					}),
				sortOptions: SORT_OPTIONS,
				sort: resolved.sort,
				onSortChange: (sort) => {
					const next = DESIGN_SORTS.find((value) => value === sort);
					if (next) update({ sort: next });
				},
				search: resolved.search ?? "",
				onSearchChange: (value) => update({ search: value || undefined }),
				page: resolved.page,
				pageSize: resolved.pageSize,
				onPageChange: (page) => onSearchChange({ ...search, page }),
				onPageSizeChange: (pageSize) => update({ pageSize }),
			}}
			emptyState={<DesignsEmptyState />}
			columns={[
				{ header: "Status", cell: (d) => <DesignStatus isDraft={d.isPrivate} /> },
				{
					header: "Type",
					cell: (d) => <Badge variant="secondary">{DESIGN_KIND_LABELS[d.kind]}</Badge>,
				},
				{ header: "Format", cell: (d) => formatPage(d.page) },
			]}
			detailsSkeleton={
				<>
					<div className="flex gap-2">
						<Skeleton className="h-5 w-20 rounded-4xl" />
						<Skeleton className="h-5 w-20 rounded-4xl" />
						<Skeleton className="h-5 w-24 rounded-4xl" />
					</div>
					{/* the Preview button */}
					<Skeleton className="my-1.5 h-5 w-20" />
				</>
			}
			renderDetails={(d) => (
				<>
					<div className="flex flex-wrap items-center gap-2">
						<DesignStatus isDraft={d.isPrivate} />
						<Badge variant="secondary">{DESIGN_KIND_LABELS[d.kind]}</Badge>
						<Badge variant="outline">{formatPage(d.page)}</Badge>
					</div>
					<CertificateLightbox
						title={`Preview of ${d.name}`}
						trigger={
							<Button variant="ghost" size="sm" className="-ml-2 w-fit text-primary hover:text-primary">
								<EyeIcon /> Preview
							</Button>
						}
					>
						<DesignPreview workspaceId={activeWorkspace.id} designId={d.id} />
					</CertificateLightbox>
				</>
			)}
			renderThumbnail={(d) => <DesignCardThumbnail workspaceId={activeWorkspace.id} designId={d.id} />}
			renderNameLink={(d, name) => (
				<Link to="/designs/$designId" params={{ designId: d.id }} className="hover:underline">
					{name}
				</Link>
			)}
			renderActions={(d) => (
				<DesignActions
					id={d.id}
					isDraft={d.isPrivate}
					isPublishing={setPrivacy.isPending && setPrivacy.variables?.id === d.id}
					onPublish={() => handleTogglePublished(d)}
				/>
			)}
			renderMenu={(d) => (
				<ItemMenu
					noun="design"
					name={d.name}
					canDelete={canDelete(d)}
					onDelete={() => handleDelete(d, items.length === 1)}
				>
					<DropdownMenuItem
						disabled={duplicate.isPending && duplicate.variables?.id === d.id}
						onClick={() => handleCopy(d)}
					>
						<CopyIcon /> Copy
					</DropdownMenuItem>
					{/* drafts are personal: only the creator can make it one again */}
					{d.createdById === user.id && (
						<DropdownMenuItem
							disabled={setPrivacy.isPending && setPrivacy.variables?.id === d.id}
							onClick={() => handleTogglePublished(d)}
						>
							{d.isPrivate ? (
								<>
									<GlobeIcon /> Publish
								</>
							) : (
								<>
									<LockIcon /> Move to Draft
								</>
							)}
						</DropdownMenuItem>
					)}
				</ItemMenu>
			)}
		/>
	);
}
