import { CircleHelpIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverHeader,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

type HelpPopoverProps = {
	/** what the help is about, e.g. "Status": titles the popover and labels the button */
	title: string;
	/** one line under the title */
	description?: string;
	children: ReactNode;
	/** classes for the trigger button */
	className?: string;
	/** classes for the popover panel, e.g. a width */
	contentClassName?: string;
};

/** A small "?" button (e.g. next to a column heading) that opens an explanation in a popover. */
export function HelpPopover({ title, description, children, className, contentClassName }: HelpPopoverProps) {
	return (
		<Popover>
			<PopoverTrigger
				render={
					<Button
						variant="ghost"
						size="icon-xs"
						aria-label={`About ${title}`}
						className={cn("text-muted-foreground hover:text-foreground", className)}
					/>
				}
			>
				<CircleHelpIcon />
			</PopoverTrigger>
			<PopoverContent align="start" className={cn("w-80 max-w-[calc(100vw-2rem)] gap-3 p-4", contentClassName)}>
				<PopoverHeader>
					<PopoverTitle>{title}</PopoverTitle>
					{description && <PopoverDescription>{description}</PopoverDescription>}
				</PopoverHeader>
				{children}
			</PopoverContent>
		</Popover>
	);
}
