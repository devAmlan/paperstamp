import { format, isValid, parseISO } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type DatePickerProps = {
	id?: string;
	/** ISO date (`yyyy-MM-dd`) or `""` when empty */
	value: string;
	onChange: (value: string) => void;
	onBlur?: () => void;
	placeholder?: string;
	isClearable?: boolean;
	"aria-invalid"?: boolean;
	className?: string;
};

const ISO_FORMAT = "yyyy-MM-dd";

export function DatePicker({
	id,
	value,
	onChange,
	onBlur,
	placeholder = "Pick a date",
	isClearable = false,
	"aria-invalid": ariaInvalid,
	className,
}: DatePickerProps) {
	const [isOpen, setIsOpen] = useState(false);
	const parsed = value ? parseISO(value) : undefined;
	const selected = parsed && isValid(parsed) ? parsed : undefined;

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		if (!open) onBlur?.();
	}

	function handleSelect(date: Date | undefined) {
		onChange(date ? format(date, ISO_FORMAT) : "");
		handleOpenChange(false);
	}

	return (
		<Popover open={isOpen} onOpenChange={handleOpenChange}>
			<PopoverTrigger
				id={id}
				aria-invalid={ariaInvalid}
				className={cn(
					"flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 text-left text-base outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30",
					!selected && "text-muted-foreground",
					className,
				)}
			>
				{selected ? format(selected, ISO_FORMAT) : placeholder}
				<CalendarIcon className="size-4 shrink-0 text-muted-foreground" />
			</PopoverTrigger>
			<PopoverContent className="w-auto p-0" align="start">
				<Calendar
					mode="single"
					selected={selected}
					defaultMonth={selected}
					onSelect={handleSelect}
					captionLayout="dropdown"
				/>
				{isClearable && selected && (
					<div className="border-t p-2">
						<Button variant="ghost" size="sm" className="w-full" onClick={() => handleSelect(undefined)}>
							Clear
						</Button>
					</div>
				)}
			</PopoverContent>
		</Popover>
	);
}
