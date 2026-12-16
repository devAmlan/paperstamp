import { CircleAlertIcon, TriangleAlertIcon } from "lucide-react";
import { type ReactElement, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverDescription,
	PopoverTitle,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const TONES = {
	warning: { icon: CircleAlertIcon, iconClass: "bg-warning/15 text-warning", confirm: "default" },
	destructive: {
		icon: TriangleAlertIcon,
		iconClass: "bg-destructive/10 text-destructive",
		confirm: "destructive",
	},
} as const;

type ConfirmPopoverProps = {
	/** the question, e.g. "Remove this design?" */
	title: string;
	/** optional consequence, e.g. "“My design #1” will be detached from this template." */
	description?: string;
	/** element that opens the confirmation, e.g. a delete icon button */
	trigger: ReactElement;
	onConfirm: () => void;
	/** say what happens: "Remove", "Delete"; avoid a bare "OK" */
	confirmLabel?: string;
	tone?: keyof typeof TONES;
};

/** small inline confirmation for quick, reversible-ish actions; use ConfirmDeleteDialog for permanent ones */
export function ConfirmPopover({
	title,
	description,
	trigger,
	onConfirm,
	confirmLabel = "Confirm",
	tone = "warning",
}: ConfirmPopoverProps) {
	const [isOpen, setIsOpen] = useState(false);
	const cancelRef = useRef<HTMLButtonElement>(null);
	const { icon: Icon, iconClass, confirm } = TONES[tone];

	function handleConfirm() {
		setIsOpen(false);
		onConfirm();
	}

	return (
		<Popover open={isOpen} onOpenChange={setIsOpen}>
			<PopoverTrigger render={trigger} />
			<PopoverContent
				side="top"
				align="end"
				sideOffset={8}
				initialFocus={cancelRef}
				className="w-72 gap-4 rounded-xl p-4 shadow-lg"
			>
				<div className="flex gap-3">
					<span className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", iconClass)}>
						<Icon className="size-4" />
					</span>
					<div className="flex min-w-0 flex-col gap-1 pt-1.5">
						<PopoverTitle className="leading-snug">{title}</PopoverTitle>
						{description && (
							<PopoverDescription className="text-sm leading-relaxed">{description}</PopoverDescription>
						)}
					</div>
				</div>
				<div className="flex justify-end gap-2">
					<Button ref={cancelRef} type="button" variant="outline" size="sm" onClick={() => setIsOpen(false)}>
						Cancel
					</Button>
					<Button type="button" variant={confirm} size="sm" onClick={handleConfirm}>
						{confirmLabel}
					</Button>
				</div>
			</PopoverContent>
		</Popover>
	);
}
