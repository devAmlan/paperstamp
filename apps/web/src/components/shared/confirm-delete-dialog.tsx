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

/** Every delete in the app goes through this. Pass `trigger` for self-contained use, or `open`/`onOpenChange` to control it (e.g. from a menu item). */
export function ConfirmDeleteDialog({
	trigger,
	open,
	onOpenChange,
	title,
	description,
	onConfirm,
}: {
	trigger?: ReactElement;
	open?: boolean;
	onOpenChange?: (open: boolean) => void;
	title: string;
	description: string;
	onConfirm: () => void;
}) {
	const [innerOpen, setInnerOpen] = useState(false);
	const isOpen = open ?? innerOpen;
	const setOpen = onOpenChange ?? setInnerOpen;

	return (
		<AlertDialog open={isOpen} onOpenChange={setOpen}>
			{trigger && <AlertDialogTrigger render={trigger} />}
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter className="[&>*:last-child]:bg-destructive/10! [&>*:last-child]:text-destructive! [&>*:last-child:hover]:bg-destructive! [&>*:last-child:hover]:text-white!">
					<AlertDialogCancel>Cancel</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						onClick={() => {
							onConfirm();
							setOpen(false);
						}}
					>
						Delete
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
