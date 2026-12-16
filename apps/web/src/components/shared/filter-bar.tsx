import { FilterIcon } from "lucide-react";
import { useState } from "react";
import { ValueFilter } from "@/components/shared/value-filter";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuGroup,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	type ActiveFilter,
	type AppliedValueFilter,
	type FilterableOption,
	type FilterGroup,
	filterId,
	filterLabel,
	filterValues,
} from "@/lib/filters";

type FilterBarProps<T> = {
	groups: readonly FilterGroup<T>[];
	items: readonly T[];
	active: readonly ActiveFilter<T>[];
	onActiveChange: (active: ActiveFilter<T>[]) => void;
};

export function FilterBar<T>({ groups, items, active, onActiveChange }: FilterBarProps<T>) {
	const [openFilterId, setOpenFilterId] = useState<string | null>(null);
	// a filter picked from the menu but with no values yet; kept here so it shows even when
	// `active` comes from the URL, which can't hold an empty filter
	const [draft, setDraft] = useState<ActiveFilter<T> | null>(null);
	const chips = draft && !active.some((f) => f.id === draft.id) ? [...active, draft] : active;

	function remove(id: string) {
		if (draft?.id === id) setDraft(null);
		if (active.some((f) => f.id === id)) onActiveChange(active.filter((f) => f.id !== id));
	}

	function handleSelect(id: string, label: string, option: FilterableOption<T>) {
		if (!active.some((f) => f.id === id)) setDraft({ id, label, option, operator: "is", values: [] });
		setOpenFilterId(id);
	}

	function handleOpenChange(filter: ActiveFilter<T>, isOpen: boolean) {
		setOpenFilterId(isOpen ? filter.id : null);
		// a filter closed without any values picked does nothing, so drop its chip
		if (!isOpen && filter.values.length === 0) remove(filter.id);
	}

	function handleApply(filter: ActiveFilter<T>, applied: AppliedValueFilter) {
		setOpenFilterId(null);
		setDraft(null);
		if (applied.values.length === 0) remove(filter.id);
		else if (active.some((f) => f.id === filter.id)) {
			onActiveChange(active.map((f) => (f.id === filter.id ? { ...f, ...applied } : f)));
		} else onActiveChange([...active, { ...filter, ...applied }]);
	}

	return (
		<div className="flex flex-wrap items-center gap-2">
			<DropdownMenu>
				<DropdownMenuTrigger render={<Button variant="outline" />}>
					<FilterIcon /> Filter
				</DropdownMenuTrigger>
				<DropdownMenuContent align="start" className="max-h-80 w-auto min-w-56 overflow-y-auto">
					{groups.map((group) => (
						<DropdownMenuGroup key={group.label ?? "default"}>
							{group.label && <DropdownMenuLabel>{group.label}</DropdownMenuLabel>}
							{group.options.map((option) => {
								const id = filterId(group.label, option.label);
								const label = filterLabel(group.label, option.label);
								return (
									<DropdownMenuItem key={id} onClick={() => handleSelect(id, label, option)}>
										{option.label}
									</DropdownMenuItem>
								);
							})}
						</DropdownMenuGroup>
					))}
				</DropdownMenuContent>
			</DropdownMenu>
			{chips.map((filter) => (
				<ValueFilter
					key={filter.id}
					label={filter.label}
					values={filterValues(filter.option, items)}
					applied={filter}
					isOpen={openFilterId === filter.id}
					onOpenChange={(isOpen) => handleOpenChange(filter, isOpen)}
					onApply={(applied) => handleApply(filter, applied)}
					onRemove={() => remove(filter.id)}
				/>
			))}
		</div>
	);
}
