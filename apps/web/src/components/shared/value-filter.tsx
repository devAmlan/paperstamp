import { ChevronDownIcon, CircleXIcon, SearchIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { FILTER_CHIP } from "@/lib/filter-chip";
import type { AppliedValueFilter, FilterOperator } from "@/lib/filters";

const OPERATORS = { is: "is", isNot: "is not" } as const satisfies Record<FilterOperator, string>;

function isFilterOperator(value: unknown): value is FilterOperator {
	return value === "is" || value === "isNot";
}

type ValueFilterProps = {
	/** e.g. "Certificate Template Name" */
	label: string;
	/** every value the user can pick from */
	values: readonly string[];
	applied: AppliedValueFilter;
	isOpen: boolean;
	onOpenChange: (isOpen: boolean) => void;
	onApply: (filter: AppliedValueFilter) => void;
	onRemove: () => void;
};

export function ValueFilter({
	label,
	values,
	applied,
	isOpen,
	onOpenChange,
	onApply,
	onRemove,
}: ValueFilterProps) {
	const summary = applied.values.length > 0 ? ` ${applied.values.join(", ")}` : "";

	return (
		<Popover open={isOpen} onOpenChange={onOpenChange}>
			<div className={FILTER_CHIP}>
				<Button
					variant="ghost"
					size="icon"
					aria-label={`Remove ${label} filter`}
					onClick={onRemove}
				>
					<CircleXIcon />
				</Button>
				<PopoverTrigger
					render={<Button variant="ghost" className="max-w-96 pl-0" />}
				>
					<span className="truncate">
						{label} {OPERATORS[applied.operator]}
						{summary}
					</span>
				</PopoverTrigger>
			</div>
			<PopoverContent align="start" className="w-72 gap-2 p-0">
				<ValueFilterForm values={values} applied={applied} onApply={onApply} />
			</PopoverContent>
		</Popover>
	);
}

type ValueFilterFormProps = {
	values: readonly string[];
	applied: AppliedValueFilter;
	onApply: (filter: AppliedValueFilter) => void;
};

// mounts with the popover, so the draft starts from the applied filter each time it opens.
// Clear applies an empty filter, which removes it: the list goes back to unfiltered.
function ValueFilterForm({ values, applied, onApply }: ValueFilterFormProps) {
	const [operator, setOperator] = useState<FilterOperator>(applied.operator);
	const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(applied.values));
	const [query, setQuery] = useState("");
	const visibleValues = values.filter((v) => v.toLowerCase().includes(query.trim().toLowerCase()));

	function handleToggle(value: string, checked: boolean) {
		setSelected((prev) => {
			const next = new Set(prev);
			if (checked) next.add(value);
			else next.delete(value);
			return next;
		});
	}

	return (
		<>
			<div className="flex flex-col gap-2 p-2.5 pb-0">
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<Button variant="ghost" size="sm" className="w-fit px-1 normal-case" />}
					>
						{OPERATORS[operator]} <ChevronDownIcon />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="start" className="w-auto">
						<DropdownMenuRadioGroup
							value={operator}
							onValueChange={(value) => {
								if (isFilterOperator(value)) setOperator(value);
							}}
						>
							<DropdownMenuRadioItem value="is">is</DropdownMenuRadioItem>
							<DropdownMenuRadioItem value="isNot">is not</DropdownMenuRadioItem>
						</DropdownMenuRadioGroup>
					</DropdownMenuContent>
				</DropdownMenu>
				<div className="relative">
					<Input
						placeholder="Select values"
						aria-label="Search values"
						value={query}
						onChange={(e) => setQuery(e.target.value)}
						className="pr-8"
					/>
					<SearchIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
				</div>
			</div>
			<ul className="flex max-h-56 flex-col overflow-y-auto px-2.5">
				{visibleValues.length === 0 ? (
					<li className="py-2 text-sm text-muted-foreground">No matching values</li>
				) : (
					visibleValues.map((value) => (
						<li key={value}>
							<label className="flex cursor-pointer items-center gap-3 rounded-md px-1 py-2 text-sm hover:bg-muted">
								<Checkbox
									checked={selected.has(value)}
									onCheckedChange={(checked) => handleToggle(value, checked)}
								/>
								{value}
							</label>
						</li>
					))
				)}
			</ul>
			<div className="flex justify-end gap-2 p-2.5 pt-0">
				<Button variant="ghost" size="sm" onClick={() => onApply({ operator: "is", values: [] })}>
					Clear
				</Button>
				<Button size="sm" onClick={() => onApply({ operator, values: [...selected] })}>
					Apply Filter
				</Button>
			</div>
		</>
	);
}
