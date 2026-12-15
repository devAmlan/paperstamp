import {
	ArrowDownUpIcon,
	CalendarIcon,
	ChevronLeftIcon,
	ChevronRightIcon,
	LayoutGridIcon,
	ListIcon,
	SearchIcon,
} from "lucide-react";
import { AnimatePresence, motion, type Variants } from "motion/react";
import { type ReactNode, useState } from "react";
import { AnimatedTableRow } from "@/components/shared/animated-table-row";
import { FilterBar } from "@/components/shared/filter-bar";
import { ListPagination } from "@/components/shared/list-pagination";
import { ListSearch } from "@/components/shared/list-search";
import { ListSortMenu, type SortOption } from "@/components/shared/list-sort-menu";
import { NoResults } from "@/components/shared/no-results";
import { ResourceCardSkeleton } from "@/components/shared/resource-card-skeleton";
import { ThumbnailFallback } from "@/components/shared/thumbnail-fallback";
import { type ActiveFilter, type FilterGroup, matchesFilters } from "@/lib/filters";
import { formatDate } from "@/lib/format-date";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { PageSize } from "@/lib/pagination";

type ResourceItem = { id: string; name: string; createdAt?: Date };

/** enough to fill the screen while the first page loads */
const SKELETON_CARDS = 6;

const PAGE_SIZES = ["10", "25", "50", "100"];

/** delay between consecutive items entering; capped so a long page still settles quickly */
const STAGGER_SECONDS = 0.035;
const MAX_STAGGERED_ITEMS = 12;

/** items rise in, staggered by index (`custom`), and fade out when removed */
const itemVariants: Variants = {
	hidden: { opacity: 0, y: 8 },
	visible: (index: number) => ({
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.22,
			ease: "easeOut",
			delay: Math.min(index, MAX_STAGGERED_ITEMS) * STAGGER_SECONDS,
		},
	}),
	exit: { opacity: 0, scale: 0.98, transition: { duration: 0.15, ease: "easeIn" } },
};

/** results swap: the old set fades out quickly, then the new one rises in */
const RESULTS_EXIT = { duration: 0.12, ease: "easeIn" } as const;
const RESULTS_ENTER = { duration: 0.22, ease: "easeOut" } as const;

/** remaining cards slide into the gap left by a removed one (position only, no resizing) */
const LAYOUT_TRANSITION = { layout: { type: "spring", bounce: 0, duration: 0.3 } } as const;

/**
 * Server-driven list state. When passed, `items` is already the filtered, sorted page from the
 * API and the toolbar (sort, filters, search, paging) reports changes instead of filtering locally.
 */
export type RemoteListControls<T> = {
	/** matching items across all pages */
	total: number;
	/** nothing has loaded yet: the toolbar works, the count and cards are skeletons */
	isPending?: boolean;
	/** a newer page is loading; the current items stay visible, dimmed */
	isFetching: boolean;
	activeFilters: ActiveFilter<T>[];
	onActiveFiltersChange: (filters: ActiveFilter<T>[]) => void;
	sortOptions: readonly SortOption[];
	sort: string;
	onSortChange: (sort: string) => void;
	search: string;
	onSearchChange: (search: string) => void;
	/** what the search matches, when more than the name */
	searchPlaceholder?: string;
	page: number;
	pageSize: PageSize;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: PageSize) => void;
};

// ponytail: without `remote`, sort/search/paging are visual only until the list comes from the API
export function ResourceList<T extends ResourceItem>({
	noun,
	filters,
	items,
	columns = [],
	renderDetails,
	detailsSkeleton,
	renderThumbnail,
	renderActions,
	renderMenu,
	renderNameLink,
	emptyState,
	initialFilters = [],
	renderTable,
	tableSkeleton,
	remote,
}: {
	/** singular, lowercase: "design", "certificate template" */
	noun: string;
	/** filter menu sections; a label renders as a section heading */
	filters: readonly FilterGroup<T>[];
	items: T[];
	/** extra table columns between Name and Created */
	columns?: { header: string; cell: (item: T) => ReactNode }[];
	/** extra content under the name/date in card view */
	renderDetails?: (item: T) => ReactNode;
	/** what `renderDetails` looks like while the first page loads */
	detailsSkeleton?: ReactNode;
	/** picture on the item's card; a placeholder without it */
	renderThumbnail?: (item: T) => ReactNode;
	/** two short action buttons: bottom of the card's text column, last cell in table view */
	renderActions?: (item: T) => ReactNode;
	/** overflow menu: top-right of the card, last cell in table view */
	renderMenu?: (item: T) => ReactNode;
	/** wraps the name in a link; in card view it stretches so the whole card opens it */
	renderNameLink?: (item: T, name: string) => ReactNode;
	/** shown instead of the card/table view when there are no items */
	emptyState?: ReactNode;
	/** filters already applied on mount, e.g. from URL search params */
	initialFilters?: ActiveFilter<T>[];
	/** table-only list with its own columns/layout: hides the card/table toggle */
	renderTable?: (items: T[]) => ReactNode;
	/** what `renderTable` looks like while the first page loads */
	tableSkeleton?: ReactNode;
	/** server-driven sort/filter/search/paging; see `RemoteListControls` */
	remote?: RemoteListControls<T>;
}) {
	const [view, setView] = useState<"card" | "table">("card");
	const plural = `${noun}s`;
	const toggleLabel = view === "card" ? "Switch to table view" : "Switch to card view";
	const [localFilters, setLocalFilters] = useState<ActiveFilter<T>[]>(initialFilters);
	const activeFilters = remote ? remote.activeFilters : localFilters;
	const setActiveFilters = remote ? remote.onActiveFiltersChange : setLocalFilters;
	const visibleItems = remote ? items : items.filter((item) => matchesFilters(item, activeFilters));
	const count = remote ? remote.total : visibleItems.length;
	const isPending = remote?.isPending ?? false;
	const isUnfilteredEmpty = remote
		? remote.total === 0 && remote.activeFilters.length === 0 && remote.search === ""
		: items.length === 0;

	// a new key cross-fades the results: between empty, no results and the list (and card/table
	// view). Within the list, rows and cards animate one by one, so filtering keeps them mounted.
	const resultsKey = isPending
		? "pending"
		: isUnfilteredEmpty && emptyState
			? "empty"
			: visibleItems.length === 0
				? "no-results"
				: view;

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="flex items-center gap-2 border-b px-6 py-4">
				{remote ? (
					<ListSortMenu
						options={remote.sortOptions}
						value={remote.sort}
						onValueChange={remote.onSortChange}
					/>
				) : (
					<Button variant="outline">
						<ArrowDownUpIcon /> Newest Created
					</Button>
				)}
				<Separator orientation="vertical" className="h-4" />
				<FilterBar
					groups={filters}
					items={items}
					active={activeFilters}
					onActiveChange={setActiveFilters}
				/>
			</div>
			<div className="flex items-center gap-3 border-b px-6 py-3">
				{isPending ? (
					<Skeleton className="h-4 w-36" />
				) : (
					<span className="text-sm">
						<strong>{count}</strong> {count === 1 ? noun : plural}
					</span>
				)}
				<div className="ml-auto flex items-center gap-2">
					{remote ? (
						<>
							<ListSearch
								plural={plural}
								placeholder={remote.searchPlaceholder}
								value={remote.search}
								onSearch={remote.onSearchChange}
							/>
							<ListPagination
								page={remote.page}
								pageSize={remote.pageSize}
								total={remote.total}
								onPageChange={remote.onPageChange}
								onPageSizeChange={remote.onPageSizeChange}
							/>
						</>
					) : (
						<>
							<div className="flex">
								<Input
									placeholder={`Search ${plural}`}
									aria-label={`Search ${plural}`}
									className="w-64 rounded-r-none"
								/>
								<Button variant="outline" size="icon" aria-label="Search" className="rounded-l-none border-l-0">
									<SearchIcon />
								</Button>
							</div>
							<Button variant="ghost" size="icon-sm" aria-label="Previous page" disabled>
								<ChevronLeftIcon />
							</Button>
							<Input aria-label="Page" defaultValue="1" className="w-12 text-center" />
							<span className="text-sm text-muted-foreground">/ {visibleItems.length === 0 ? 0 : 1}</span>
							<Button variant="ghost" size="icon-sm" aria-label="Next page" disabled>
								<ChevronRightIcon />
							</Button>
							<Select defaultValue="10">
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{PAGE_SIZES.map((n) => (
										<SelectItem key={n} value={n}>
											{n} / page
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</>
					)}
					{!renderTable && (
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									variant="outline"
									size="icon"
									aria-label={toggleLabel}
									onClick={() => setView(view === "card" ? "table" : "card")}
								/>
							}
						>
							{view === "card" ? <ListIcon /> : <LayoutGridIcon />}
						</TooltipTrigger>
						<TooltipContent>{toggleLabel}</TooltipContent>
					</Tooltip>
					)}
				</div>
			</div>
			<div
				aria-busy={isPending || remote?.isFetching}
				className={cn("transition-opacity", remote?.isFetching && "opacity-60")}
			>
				<AnimatePresence mode="wait" initial={false}>
					<motion.div
						key={resultsKey}
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0, transition: RESULTS_ENTER }}
						exit={{ opacity: 0, transition: RESULTS_EXIT }}
					>
						{isPending && renderTable ? (
							tableSkeleton
						) : isPending ? (
							<div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
								{Array.from({ length: SKELETON_CARDS }, (_, i) => (
									<ResourceCardSkeleton key={i} details={detailsSkeleton} />
								))}
							</div>
						) : isUnfilteredEmpty && emptyState ? (
							emptyState
						) : visibleItems.length === 0 ? (
							<NoResults
								plural={plural}
								search={remote?.search ?? ""}
								hasFilters={activeFilters.length > 0}
								onClearSearch={remote ? () => remote.onSearchChange("") : undefined}
								onClearFilters={() => setActiveFilters([])}
							/>
						) : renderTable ? (
							renderTable(visibleItems)
						) : view === "card" ? (
							// relative: popLayout takes exiting cards out of the grid flow
							<ul className="relative grid grid-cols-1 gap-6 p-6 lg:grid-cols-2">
								<AnimatePresence mode="popLayout">
									{visibleItems.map((item, index) => (
										<motion.li
											key={item.id}
											layout="position"
											custom={index}
											variants={itemVariants}
											initial="hidden"
											animate="visible"
											exit="exit"
											transition={LAYOUT_TRANSITION}
										>
											<Card className="group relative h-full gap-5 rounded-2xl p-4 transition-shadow hover:shadow-md sm:flex-row">
												{/* decorative: the card's text says what it is */}
												<div
													aria-hidden
													className="aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border bg-muted/40 transition-colors group-hover:bg-muted/60 sm:w-2/5"
												>
													{renderThumbnail ? renderThumbnail(item) : <ThumbnailFallback />}
												</div>
												<div className="absolute top-3 right-3 z-10 rounded-lg bg-background/90 backdrop-blur">
													{renderMenu?.(item)}
												</div>
												<div className="flex min-w-0 flex-1 flex-col gap-3">
													<div className="flex flex-col gap-1.5 sm:pr-10">
														<h2 className="truncate text-lg font-semibold [&>a]:outline-none [&>a]:after:absolute [&>a]:after:inset-0 [&>a]:after:rounded-2xl [&>a]:after:content-[''] [&>a:focus-visible]:after:ring-2 [&>a:focus-visible]:after:ring-ring">
															{renderNameLink ? renderNameLink(item, item.name) : item.name}
														</h2>
														<span className="flex items-center gap-2 text-sm text-muted-foreground">
															<CalendarIcon className="size-4" /> Created {formatDate(item.createdAt)}
														</span>
													</div>
													{renderDetails && (
														<div className="relative z-10 flex flex-col gap-3">{renderDetails(item)}</div>
													)}
													{renderActions && (
														<div className="relative z-10 mt-auto flex flex-wrap gap-2 border-t pt-3">
															{renderActions(item)}
														</div>
													)}
												</div>
											</Card>
										</motion.li>
									))}
								</AnimatePresence>
							</ul>
						) : (
							<div className="p-6">
								<Card className="py-0">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead className="px-6">Name</TableHead>
												{columns.map((c) => (
													<TableHead key={c.header}>{c.header}</TableHead>
												))}
												<TableHead>Created</TableHead>
												<TableHead className="px-6 text-right">Actions</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{visibleItems.map((item, index) => (
													<AnimatedTableRow key={item.id} index={index}>
														<TableCell className="px-6 font-medium">
															{renderNameLink ? renderNameLink(item, item.name) : item.name}
														</TableCell>
														{columns.map((c) => (
															<TableCell key={c.header}>{c.cell(item)}</TableCell>
														))}
														<TableCell>{formatDate(item.createdAt)}</TableCell>
														<TableCell className="px-6">
															<div className="flex justify-end gap-2">
																{renderActions?.(item)}
																{renderMenu?.(item)}
															</div>
														</TableCell>
													</AnimatedTableRow>
												))}
										</TableBody>
									</Table>
								</Card>
							</div>
						)}
					</motion.div>
				</AnimatePresence>
			</div>
		</div>
	);
}
