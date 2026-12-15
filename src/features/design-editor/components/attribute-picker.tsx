import { BracesIcon, SearchIcon } from "lucide-react";
import { type KeyboardEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ATTRIBUTE_TYPE_ICON, type Attribute } from "@/features/design-editor/attributes";
import { cn } from "@/lib/utils";

type AttributePickerProps = {
	attributes: readonly Attribute[];
	onPick: (attribute: Attribute) => void;
};

/** toolbar button that inserts an attribute's placeholder into the selected text */
export function AttributePicker({ attributes, onPick }: AttributePickerProps) {
	const listId = useId();
	const [isOpen, setIsOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(0);
	const needle = query.trim().toLowerCase();
	const matches = attributes.filter(
		(a) => a.label.toLowerCase().includes(needle) || a.placeholder.toLowerCase().includes(needle),
	);
	const active = Math.min(activeIndex, matches.length - 1);

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		setQuery("");
		setActiveIndex(0);
	}

	function pick(attribute: Attribute) {
		onPick(attribute);
		handleOpenChange(false);
	}

	function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		if (e.key === "ArrowDown") {
			setActiveIndex(Math.min(active + 1, matches.length - 1));
		} else if (e.key === "ArrowUp") {
			setActiveIndex(Math.max(active - 1, 0));
		} else if (e.key === "Enter") {
			const attribute = matches[active];
			if (attribute) pick(attribute);
		} else {
			return;
		}
		e.preventDefault();
	}

	return (
		<Popover open={isOpen} onOpenChange={handleOpenChange}>
			<Tooltip>
				<TooltipTrigger
					render={
						<PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Add attribute" />} />
					}
				>
					<BracesIcon />
				</TooltipTrigger>
				<TooltipContent>Add Attribute</TooltipContent>
			</Tooltip>
			<PopoverContent align="start" className="w-72 gap-0 p-0">
				<div className="relative border-b p-2">
					<Input
						role="combobox"
						aria-label="Search attributes"
						aria-expanded
						aria-controls={listId}
						aria-activedescendant={matches[active] ? `${listId}-${active}` : undefined}
						value={query}
						onChange={(e) => {
							setQuery(e.target.value);
							setActiveIndex(0);
						}}
						onKeyDown={handleKeyDown}
						placeholder="Search attribute…"
						className="pr-8"
					/>
					<SearchIcon
						aria-hidden
						className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground"
					/>
				</div>
				<div id={listId} role="listbox" aria-label="Attributes" className="max-h-64 overflow-y-auto p-1">
					{matches.length === 0 && (
						<p className="px-2 py-6 text-center text-sm text-muted-foreground">No attributes found.</p>
					)}
					{matches.map((attribute, index) => {
						const Icon = ATTRIBUTE_TYPE_ICON[attribute.type];
						return (
							<div
								key={attribute.placeholder}
								id={`${listId}-${index}`}
								role="option"
								aria-selected={index === active}
								tabIndex={-1}
								onPointerMove={() => setActiveIndex(index)}
								onClick={() => pick(attribute)}
								onKeyDown={(e) => e.key === "Enter" && pick(attribute)}
								className={cn(
									"flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-sm",
									index === active && "bg-accent text-accent-foreground",
								)}
							>
								<span className="truncate">{attribute.label}</span>
								<Icon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
							</div>
						);
					})}
				</div>
			</PopoverContent>
		</Popover>
	);
}
