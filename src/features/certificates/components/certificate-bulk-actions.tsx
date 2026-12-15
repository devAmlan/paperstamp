import { BanIcon, CheckIcon, DownloadIcon, LoaderCircleIcon, SendIcon, Trash2Icon } from "lucide-react";
import { BulkActionBar } from "@/components/shared/bulk-action-bar";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import type { ReviewAction } from "@/features/certificates/api/certificate-mutations";
import { useCan } from "@/hooks/use-can";
import { ApproveCertificatesDialog } from "@/features/certificates/components/approve-certificates-dialog";
import { ExportCertificatesDialog } from "@/features/certificates/components/export-certificates-dialog";
import { RejectCertificatesDialog } from "@/features/certificates/components/reject-certificates-dialog";

type CertificateBulkActionsProps = {
	selectedIds: readonly string[];
	isAllSelected: boolean;
	/** selected certificates an owner can approve (waiting for approval or rejected) */
	approvableIds: readonly string[];
	/** selected certificates an owner can reject (waiting for approval or issued) */
	rejectableIds: readonly string[];
	/** how many of `rejectableIds` are already issued */
	rejectableIssuedCount: number;
	/** selected certificates an owner rejected (can be sent for approval again) */
	rejectedIds: readonly string[];
	/** owners only */
	canApprove: boolean;
	reviewing: ReviewAction | null;
	onReview: (action: ReviewAction, ids: readonly string[], reason?: string) => Promise<unknown>;
	/** owners and admins only */
	canDelete: boolean;
	/** selected certificates the user may delete (admins: their own that aren't issued) */
	deletableIds: readonly string[];
	isDeleting: boolean;
	onClear: () => void;
	onDelete: () => void;
};

export function CertificateBulkActions({
	selectedIds,
	isAllSelected,
	approvableIds,
	rejectableIds,
	rejectableIssuedCount,
	rejectedIds,
	canApprove,
	reviewing,
	onReview,
	canDelete,
	deletableIds,
	isDeleting,
	onClear,
	onDelete,
}: CertificateBulkActionsProps) {
	const canExport = useCan()("certificate.export");
	const selectedCount = selectedIds.length;
	const deleteCount = deletableIds.length;
	const deleteNoun = deleteCount === 1 ? "1 certificate" : `${deleteCount} certificates`;
	return (
		<BulkActionBar
			label="Selected certificates actions"
			count={isAllSelected ? `All (${selectedCount})` : selectedCount}
			onClear={onClear}
		>
			{canExport && (
				<ExportCertificatesDialog
					ids={selectedIds}
					trigger={
						<Button variant="ghost" size="sm" aria-label="Export">
							<DownloadIcon /> <span className="hidden sm:inline">Export</span>
						</Button>
					}
				/>
			)}
			{/* v2 (email): Resend Email
			<Button variant="ghost" size="sm" aria-label="Resend Email">
				<MailIcon /> <span className="hidden sm:inline">Resend Email</span>
			</Button>
			*/}
			{canApprove && (
				<ApproveCertificatesDialog
					count={approvableIds.length}
					isPending={reviewing === "approve"}
					onApprove={() => onReview("approve", approvableIds)}
					trigger={
						<Button
							variant="ghost"
							size="sm"
							aria-label={`Approve ${approvableIds.length}`}
							title={approvableIds.length === 0 ? "Select certificates waiting for approval or rejected" : undefined}
							disabled={approvableIds.length === 0 || reviewing !== null}
							className="text-success hover:bg-success/10 hover:text-success"
						>
							<CheckIcon /> <span className="hidden sm:inline">Approve{approvableIds.length > 0 ? ` (${approvableIds.length})` : ""}</span>
						</Button>
					}
				/>
			)}
			{canApprove && (
				<RejectCertificatesDialog
					count={rejectableIds.length}
					issuedCount={rejectableIssuedCount}
					isPending={reviewing === "reject"}
					onReject={(reason) => onReview("reject", rejectableIds, reason)}
					trigger={
						<Button
							variant="ghost"
							size="sm"
							aria-label={`Reject ${rejectableIds.length}`}
							title={rejectableIds.length === 0 ? "Select certificates waiting for approval or issued" : undefined}
							disabled={rejectableIds.length === 0 || reviewing !== null}
							className="text-destructive hover:bg-destructive/10 hover:text-destructive"
						>
							<BanIcon /> <span className="hidden sm:inline">Reject{rejectableIds.length > 0 ? ` (${rejectableIds.length})` : ""}</span>
						</Button>
					}
				/>
			)}
			{/* owners approve rejected certificates directly instead */}
			{!canApprove && (
				<Button
					variant="ghost"
					size="sm"
					aria-label="Send for Approval"
					title={rejectedIds.length === 0 ? "Select rejected certificates to send them for approval again" : undefined}
					disabled={rejectedIds.length === 0 || reviewing !== null}
					onClick={() => void onReview("submit", rejectedIds).catch(() => undefined)}
				>
					{reviewing === "submit" ? <LoaderCircleIcon className="animate-spin" /> : <SendIcon />}{" "}
					<span className="hidden sm:inline">
						Send for Approval{rejectedIds.length > 0 ? ` (${rejectedIds.length})` : ""}
					</span>
				</Button>
			)}
			{canDelete && (
				<ConfirmDeleteDialog
					title={`Delete ${deleteNoun}?`}
					description={`${deleteCount === 1 ? "This certificate" : "These certificates"} will be deleted.${deleteCount < selectedCount ? ` The other ${selectedCount - deleteCount} selected can't be deleted by you and stay.` : ""} Deleted certificates still count toward your plan's usage. This can't be undone.`}
					onConfirm={onDelete}
					trigger={
						<Button
							variant="ghost"
							size="sm"
							aria-label={`Delete ${deleteCount}`}
							title={
								deleteCount === 0
									? "You can delete only certificates you created that aren't approved: draft, scheduled, waiting for approval, rejected or expired"
									: undefined
							}
							disabled={isDeleting || deleteCount === 0}
							className="text-destructive hover:bg-destructive/10 hover:text-destructive"
						>
							{isDeleting ? <LoaderCircleIcon className="animate-spin" /> : <Trash2Icon />}{" "}
							<span className="hidden sm:inline">
								{isDeleting
									? "Deleting…"
									: `Delete${deleteCount > 0 && deleteCount < selectedCount ? ` (${deleteCount})` : ""}`}
							</span>
						</Button>
					}
				/>
			)}
		</BulkActionBar>
	);
}
