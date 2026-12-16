import { type ReactElement, useState } from "react";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";

type ApproveCertificatesDialogProps = {
	count: number;
	trigger: ReactElement;
	isPending: boolean;
	/** resolves when the approval is saved, so the dialog can close */
	onApprove: () => Promise<unknown>;
};

/** Asks an owner to confirm before approving (issuing) certificates. */
export function ApproveCertificatesDialog({ count, trigger, isPending, onApprove }: ApproveCertificatesDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const noun = count === 1 ? "this certificate" : `${count} certificates`;

	async function handleApprove() {
		try {
			await onApprove();
			setIsOpen(false);
		} catch {
			// the caller shows the error; keep the dialog open to retry
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !isPending && setIsOpen(open)}>
			<DialogTrigger render={trigger} />
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Approve {noun}?</DialogTitle>
					<DialogDescription>
						{count === 1 ? "It's" : "They're"} issued right away and {count === 1 ? "its" : "their"} verification{" "}
						{count === 1 ? "page goes" : "pages go"} live for the {count === 1 ? "recipient" : "recipients"}.
					</DialogDescription>
				</DialogHeader>
				<DialogFooter>
					<DialogClose render={<Button variant="outline" disabled={isPending} />}>Cancel</DialogClose>
					<LoadingButton isLoading={isPending} loadingText="Approving…" onClick={() => void handleApprove()}>
						Approve
					</LoadingButton>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
