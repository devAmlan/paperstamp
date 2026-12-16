import { LoaderCircleIcon } from "lucide-react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useSignOut } from "@/hooks/use-sign-out";

type SignOutDialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

/** confirms before ending the session; controlled so a menu item can open it */
export function SignOutDialog({ open, onOpenChange }: SignOutDialogProps) {
	const signOut = useSignOut();

	function handleOpenChange(next: boolean) {
		// keep it open while the request is in flight
		if (!signOut.isPending) onOpenChange(next);
	}

	return (
		<AlertDialog open={open} onOpenChange={handleOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Log out?</AlertDialogTitle>
					<AlertDialogDescription>
						You'll need to sign in again to manage your certificates. Unsaved changes will be lost.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={signOut.isPending}>Cancel</AlertDialogCancel>
					<AlertDialogAction disabled={signOut.isPending} onClick={() => signOut.mutate()}>
						{signOut.isPending && <LoaderCircleIcon className="animate-spin" />}
						{signOut.isPending ? "Logging out…" : "Log Out"}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
