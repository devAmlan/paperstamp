import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isPageSize, PAGE_SIZES, type PageSize } from "@/lib/pagination";

type ListPaginationProps = {
	page: number;
	pageSize: PageSize;
	total: number;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: PageSize) => void;
};

/** Previous / page input / next and a page-size picker for a server-paginated list. */
export function ListPagination({
	page,
	pageSize,
	total,
	onPageChange,
	onPageSizeChange,
}: ListPaginationProps) {
	const pageCount = Math.max(1, Math.ceil(total / pageSize));

	return (
		<>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Previous page"
				disabled={page <= 1}
				onClick={() => onPageChange(Math.min(page - 1, pageCount))}
			>
				<ChevronLeftIcon />
			</Button>
			{/* keyed so the draft resets whenever the applied page changes */}
			<PageInput key={page} page={page} pageCount={pageCount} onPageChange={onPageChange} />
			<span className="text-sm text-muted-foreground">/ {pageCount}</span>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Next page"
				disabled={page >= pageCount}
				onClick={() => onPageChange(page + 1)}
			>
				<ChevronRightIcon />
			</Button>
			<Select
				value={String(pageSize)}
				onValueChange={(value) => {
					const size = Number(value);
					if (isPageSize(size)) onPageSizeChange(size);
				}}
			>
				<SelectTrigger aria-label="Items per page">
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{PAGE_SIZES.map((size) => (
						<SelectItem key={size} value={String(size)}>
							{size} / page
						</SelectItem>
					))}
				</SelectContent>
			</Select>
		</>
	);
}

type PageInputProps = {
	page: number;
	pageCount: number;
	onPageChange: (page: number) => void;
};

/** Type a page number and press Enter (or leave the field) to jump to it; out-of-range values clamp. */
function PageInput({ page, pageCount, onPageChange }: PageInputProps) {
	const [draft, setDraft] = useState(String(page));

	function commit() {
		const parsed = Number.parseInt(draft, 10);
		const next = Number.isNaN(parsed) ? page : Math.min(Math.max(parsed, 1), pageCount);
		setDraft(String(next));
		if (next !== page) onPageChange(next);
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		commit();
	}

	return (
		<form onSubmit={handleSubmit}>
			<Input
				aria-label="Page"
				inputMode="numeric"
				value={draft}
				onChange={(event) => setDraft(event.target.value)}
				onBlur={commit}
				className="w-12 text-center"
			/>
		</form>
	);
}
