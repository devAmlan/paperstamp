import { type ReactElement, useState } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type TypeToConfirmDialogProps = {
	trigger: ReactElement;
	title: string;
	description: string;
	/** text the user must type exactly before the action unlocks */
	confirmText: string;
	actionLabel: string;
	onConfirm: () => void;
};

/** for destructive actions that can't be undone and affect more than one item */
export function TypeToConfirmDialog({
	trigger,
	title,
	description,
	confirmText,
	actionLabel,
	onConfirm,
}: TypeToConfirmDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [typed, setTyped] = useState("");

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		if (!open) setTyped("");
	}

	return (
		<AlertDialog open={isOpen} onOpenChange={handleOpenChange}>
			<AlertDialogTrigger render={trigger} />
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
					<div className="flex w-full flex-col gap-2 text-left">
						<Label htmlFor="type-to-confirm">
							Type <span className="font-mono font-semibold">{confirmText}</span> to confirm
						</Label>
						<Input
							id="type-to-confirm"
							autoComplete="off"
							value={typed}
							onChange={(e) => setTyped(e.target.value)}
						/>
					</div>
				</AlertDialogHeader>
				<AlertDialogFooter className="[&>*:last-child]:bg-destructive/10! [&>*:last-child]:text-destructive! [&>*:last-child:hover]:bg-destructive! [&>*:last-child:hover]:text-white!">
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={typed !== confirmText}
						onClick={() => {
							handleOpenChange(false);
							onConfirm();
						}}
					>
						{actionLabel}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
