import { Button } from "@/components/ui/button";

type SelectAllBannerProps = {
	/** plural noun, e.g. "certificates" */
	plural: string;
	/** rows ticked on this page */
	pageCount: number;
	/** rows matching the filters, across all pages */
	total: number;
	/** how many are selected across pages, or null while only this page is */
	allCount: number | null;
	/** the most one bulk action can change */
	max: number;
	isLoading: boolean;
	onSelectAll: () => void;
	onClear: () => void;
};

/**
 * Gmail-style strip above a table once every row on the page is ticked: offers to select every
 * matching row across pages, then to clear that selection.
 */
export function SelectAllBanner({
	plural,
	pageCount,
	total,
	allCount,
	max,
	isLoading,
	onSelectAll,
	onClear,
}: SelectAllBannerProps) {
	return (
		<div
			role="status"
			className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b bg-primary/15 px-6 py-2.5 text-sm"
		>
			{allCount !== null ? (
				<>
					{total > max
						? `The first ${allCount.toLocaleString()} ${plural} are selected (the most one action can change).`
						: `All ${allCount.toLocaleString()} ${plural} are selected.`}
					<Button variant="link" className="h-auto p-0" onClick={onClear}>
						Clear selection
					</Button>
				</>
			) : (
				<>
					All {pageCount} {plural} on this page are selected.
					<Button variant="link" className="h-auto p-0" disabled={isLoading} onClick={onSelectAll}>
						{isLoading
							? "Selecting…"
							: total > max
								? `Select the first ${max.toLocaleString()} of ${total.toLocaleString()}`
								: `Select all ${total.toLocaleString()} ${plural}`}
					</Button>
				</>
			)}
		</div>
	);
}
