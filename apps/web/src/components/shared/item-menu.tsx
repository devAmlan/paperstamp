import { MoreVerticalIcon, Trash2Icon } from "lucide-react";
import { type ReactNode, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type ItemMenuProps = {
	/** lowercase, e.g. "design" */
	noun: string;
	name: string;
	onDelete: () => void;
	/** false hides Delete, e.g. when the caller's role can't delete (default true) */
	canDelete?: boolean;
	/** menu items above Delete */
	children: ReactNode;
};

/** overflow menu for list items: the given actions, then Delete */
export function ItemMenu({ noun, name, onDelete, canDelete = true, children }: ItemMenuProps) {
	const [confirmOpen, setConfirmOpen] = useState(false);

	return (
		<>
			<DropdownMenu>
				<DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label="More actions" />}>
					<MoreVerticalIcon />
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					{children}
					{canDelete && (
						<>
							<DropdownMenuSeparator />
							<DropdownMenuItem variant="destructive" onClick={() => setConfirmOpen(true)}>
								<Trash2Icon /> Delete
							</DropdownMenuItem>
						</>
					)}
				</DropdownMenuContent>
			</DropdownMenu>
			<ConfirmDeleteDialog
				open={confirmOpen}
				onOpenChange={setConfirmOpen}
				title={`Delete ${noun}?`}
				description={`“${name}” will be permanently deleted. This can't be undone.`}
				onConfirm={onDelete}
			/>
		</>
	);
}
