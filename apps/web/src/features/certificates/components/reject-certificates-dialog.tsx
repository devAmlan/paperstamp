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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type RejectCertificatesDialogProps = {
	count: number;
	trigger: ReactElement;
	isPending: boolean;
	/** how many of them are already issued: rejecting takes those offline */
	issuedCount?: number;
	/** resolves when the rejection is saved, so the dialog can close */
	onReject: (reason: string) => Promise<unknown>;
};

function description(count: number, issuedCount: number): string {
	const one = count === 1;
	const fix = `Your team can fix ${one ? "it" : "them"} and send ${one ? "it" : "them"} for approval again.`;
	if (issuedCount === 0) return `${one ? "It" : "They"} won't be issued. ${fix}`;
	if (issuedCount === count) {
		return `${one ? "It's" : "They're"} taken offline: the verification ${one ? "page stops" : "pages stop"} working. ${fix}`;
	}
	return `${issuedCount} already issued will be taken offline and their verification pages stop working; the other ${count - issuedCount} won't be issued. ${fix}`;
}

/** Asks an owner for an optional reason before rejecting certificates. */
export function RejectCertificatesDialog({ count, trigger, isPending, issuedCount = 0, onReject }: RejectCertificatesDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [reason, setReason] = useState("");
	const noun = count === 1 ? "this certificate" : `${count} certificates`;

	async function handleReject() {
		try {
			await onReject(reason.trim());
			setIsOpen(false);
			setReason("");
		} catch {
			// the caller shows the error; keep the dialog open to retry
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={(open) => !isPending && setIsOpen(open)}>
			<DialogTrigger render={trigger} />
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>Reject {noun}?</DialogTitle>
					<DialogDescription>{description(count, issuedCount)}</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-2 px-8 pb-8">
					<Label htmlFor="reject-reason">Reason (optional)</Label>
					<Textarea
						id="reject-reason"
						value={reason}
						maxLength={500}
						placeholder="e.g. The course name is wrong"
						onChange={(e) => setReason(e.target.value)}
					/>
				</div>
				<DialogFooter>
					<DialogClose render={<Button variant="outline" disabled={isPending} />}>Cancel</DialogClose>
					<LoadingButton
						variant="destructive"
						isLoading={isPending}
						loadingText="Rejecting…"
						onClick={() => void handleReject()}
					>
						Reject
					</LoadingButton>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
