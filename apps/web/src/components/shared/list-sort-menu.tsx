import { ArrowDownUpIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type SortOption = { value: string; label: string };

type ListSortMenuProps = {
	options: readonly SortOption[];
	value: string;
	onValueChange: (value: string) => void;
};

/** "Newest Created" style sort picker; the trigger shows the selected option. */
export function ListSortMenu({ options, value, onValueChange }: ListSortMenuProps) {
	const selected = options.find((option) => option.value === value);

	return (
		<DropdownMenu>
			<DropdownMenuTrigger render={<Button variant="outline" />}>
				<ArrowDownUpIcon /> {selected?.label ?? "Sort"}
			</DropdownMenuTrigger>
			<DropdownMenuContent align="start" className="w-auto min-w-56">
				<DropdownMenuRadioGroup
					value={value}
					onValueChange={(next) => {
						if (typeof next === "string") onValueChange(next);
					}}
				>
					{options.map((option) => (
						<DropdownMenuRadioItem
							key={option.value}
							value={option.value}
							// same look as the filter menu's options
							className="rounded-lg py-2 pl-2.5 font-mono text-[0.8125rem]"
						>
							{option.label}
						</DropdownMenuRadioItem>
					))}
				</DropdownMenuRadioGroup>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
