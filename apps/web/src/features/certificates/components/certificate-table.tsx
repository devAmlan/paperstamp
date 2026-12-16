import { Link } from "@tanstack/react-router";
import { AnimatePresence } from "motion/react";
import { type ReactNode, useState } from "react";
import { toast } from "@/lib/toast";
import { AnimatedTableRow } from "@/components/shared/animated-table-row";
import { SelectAllBanner } from "@/components/shared/select-all-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { type ReviewAction, useDeleteCertificates } from "@/features/certificates/api/certificate-mutations";
import { ApproveCertificatesDialog } from "@/features/certificates/components/approve-certificates-dialog";
import { CertificateBulkActions } from "@/features/certificates/components/certificate-bulk-actions";
import { useCanDeleteCertificate } from "@/features/certificates/hooks/use-can-delete-certificate";
import { RejectCertificatesDialog } from "@/features/certificates/components/reject-certificates-dialog";
import { CertificateStatusIcons, CertificateStatusIconsSkeleton } from "@/features/certificates/components/certificate-status-icons";
import { CertificateStatusLegend } from "@/features/certificates/components/certificate-status-legend";
import { useReviewWithUndo } from "@/features/certificates/hooks/use-review-with-undo";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";
import type { IssuedCertificate } from "@/lib/certificate-types";
import type { CertificateListParams } from "@/features/certificates/list-search";
import { MAX_BULK_SELECTION, useSelectAllMatching } from "@/features/certificates/hooks/use-select-all-matching";

type CertificateTableProps = {
	certificates: IssuedCertificate[];
	/** how many certificates match the list's filters, across pages */
	total?: number;
	/** the list's query, to select every matching certificate */
	params?: CertificateListParams;
};

/**
 * Keeps the Actions column in view while the rest of the table scrolls sideways. The cell is
 * opaque so scrolled content doesn't show through; the row's hover/selected tint is repeated as a
 * gradient layer over it, and a 1px line marks its left edge.
 */
const STICKY_ACTIONS =
	"sticky right-0 z-10 bg-background before:absolute before:inset-y-0 before:left-0 before:w-px before:bg-border group-hover:bg-linear-to-r group-hover:from-muted/50 group-hover:to-muted/50 group-data-[state=selected]:bg-muted";

/** Column headings; `children` is the select-all checkbox. */
function CertificateTableHeader({ children }: { children: ReactNode }) {
	return (
		<TableHeader>
			<TableRow className="group">
				<TableHead className="w-12 px-6">
					{children}
				</TableHead>
				<TableHead>Name</TableHead>
				<TableHead>Email</TableHead>
				<TableHead>Certificate Template</TableHead>
				<TableHead>Issue Date</TableHead>
				<TableHead>
					<span className="inline-flex items-center gap-1">
						Status
						<CertificateStatusLegend />
					</span>
				</TableHead>
				<TableHead>Expiration Date</TableHead>
				<TableHead className={cn("px-6 text-right", STICKY_ACTIONS)}>Actions</TableHead>
			</TableRow>
		</TableHeader>
	);
}

/** rows shown while the first page loads */
const SKELETON_ROWS = 10;

/** The table while its certificates load. */
export function CertificateTableSkeleton() {
	return (
		<div className="p-6">
			<Card className="gap-0 py-0">
				<Table>
					<CertificateTableHeader>
						<Checkbox aria-label="Select all certificates" disabled />
					</CertificateTableHeader>
					<TableBody>
						{Array.from({ length: SKELETON_ROWS }, (_, row) => (
							<TableRow key={row} className="group">
								<TableCell className="px-6">
									<Skeleton className="size-4 rounded-[4px]" />
								</TableCell>
								<TableCell>
									<Skeleton className="my-0.5 h-4 w-28" />
								</TableCell>
								<TableCell>
									<Skeleton className="my-0.5 h-4 w-44" />
								</TableCell>
								<TableCell>
									<Skeleton className="my-0.5 h-4 w-40" />
								</TableCell>
								<TableCell>
									<Skeleton className="my-0.5 h-4 w-24" />
								</TableCell>
								<TableCell>
									<CertificateStatusIconsSkeleton />
								</TableCell>
								<TableCell>
									<Skeleton className="my-0.5 h-4 w-24" />
								</TableCell>
								<TableCell className={cn("px-6", STICKY_ACTIONS)}>
									<div className="flex items-center justify-end gap-4">
										<Skeleton className="h-4 w-12" />
										<Skeleton className="h-4 w-9" />
									</div>
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Card>
		</div>
	);
}

export function CertificateTable({ certificates, total = certificates.length, params }: CertificateTableProps) {
	const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
	const allMatching = useSelectAllMatching(params);
	// drafts aren't certificates yet: they're continued, not selected for bulk actions
	const selectable = certificates.filter((c) => c.issuanceId === undefined);
	// only rows still visible count: a filter change can hide selected rows
	const pageSelected = selectable.filter((c) => selectedIds.has(c.id));
	const isPageSelected = selectable.length > 0 && pageSelected.length === selectable.length;
	const selected = allMatching.certificates ?? pageSelected;
	const isAllSelected = allMatching.certificates !== null || (isPageSelected && total <= selectable.length);
	const isSomeSelected = pageSelected.length > 0 && !isPageSelected;
	const canSelectMore = isPageSelected && allMatching.certificates === null && total > selectable.length;
	// same rules as the row actions: approve waiting or rejected ones, reject waiting or issued ones
	const approvableIds = selected
		.filter((c) => c.status.state === "pending_approval" || c.status.state === "rejected")
		.map((c) => c.id);
	const rejectable = selected.filter((c) => c.status.state === "pending_approval" || c.status.state === "issued");
	const rejectedIds = selected.filter((c) => c.status.state === "rejected").map((c) => c.id);
	const { activeWorkspace } = useSession();
	const can = useCan();
	const canDelete = can("certificate.delete");
	const canDeleteCertificate = useCanDeleteCertificate();
	// admins may delete only the selected ones they issued that aren't live
	const deletableIds = selected.filter(canDeleteCertificate).map((c) => c.id);
	const canApprove = can("certificate.approve");
	const deleteCertificates = useDeleteCertificates(activeWorkspace.id);
	const { review, reviewWithUndo } = useReviewWithUndo(activeWorkspace.id);

	async function handleReview(action: ReviewAction, ids: readonly string[], reason?: string) {
		await reviewWithUndo(
			action,
			certificates.filter((c) => ids.includes(c.id)),
			reason,
		);
		clearSelection();
	}

	function isReviewing(id: string, action: ReviewAction): boolean {
		return review.isPending && review.variables.action === action && review.variables.ids.includes(id);
	}

	function handleDelete() {
		const ids = deletableIds;
		deleteCertificates.mutate(ids, {
			onSuccess: ({ deleted }) => {
				clearSelection();
				toast.success(deleted === 1 ? "Certificate deleted" : `${deleted} certificates deleted`);
			},
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't delete the certificates. Please try again."),
		});
	}

	function clearSelection() {
		setSelectedIds(new Set());
		allMatching.clear();
	}

	function handleToggleAll(checked: boolean) {
		allMatching.clear();
		setSelectedIds(checked ? new Set(selectable.map((c) => c.id)) : new Set());
	}

	function handleToggle(id: string, checked: boolean) {
		allMatching.clear();
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (checked) next.add(id);
			else next.delete(id);
			return next;
		});
	}

	return (
		<div className="p-6">
			<Card className="gap-0 py-0">
				{(canSelectMore || allMatching.certificates) && (
					<SelectAllBanner
						plural="certificates"
						pageCount={selectable.length}
						total={total}
						allCount={allMatching.certificates?.length ?? null}
						max={MAX_BULK_SELECTION}
						isLoading={allMatching.isLoading}
						onSelectAll={() => void allMatching.selectAll(total)}
						onClear={clearSelection}
					/>
				)}
				<Table>
					<CertificateTableHeader>
						<Checkbox
							aria-label="Select all certificates"
							checked={isPageSelected}
							disabled={selectable.length === 0}
							indeterminate={isSomeSelected}
							onCheckedChange={handleToggleAll}
						/>
					</CertificateTableHeader>
					<TableBody>
						{certificates.map((c, index) => {
							const isSelected = selectedIds.has(c.id);
							const state = c.status.state;
							return (
								<AnimatedTableRow
									key={c.id}
									index={index}
									className="group"
									data-state={isSelected ? "selected" : undefined}
								>
									<TableCell className="px-6">
										{c.issuanceId === undefined && (
											<Checkbox
												aria-label={`Select ${c.name}`}
												checked={isSelected}
												onCheckedChange={(checked) => handleToggle(c.id, checked)}
											/>
										)}
									</TableCell>
									<TableCell className="font-medium">
										{c.code ? (
											<Tooltip>
												<TooltipTrigger
													render={
														<Link
															to="/certificates/$certificateId"
															params={{ certificateId: c.id }}
															className="rounded-sm underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
														/>
													}
												>
													{c.name}
												</TooltipTrigger>
												<TooltipContent>
													Certificate ID: <span className="font-mono">{c.code}</span>
												</TooltipContent>
											</Tooltip>
										) : (
											c.name
										)}
									</TableCell>
									<TableCell className="text-muted-foreground">{c.recipientEmail}</TableCell>
									<TableCell>{c.templateName}</TableCell>
									<TableCell>{formatDate(c.createdAt)}</TableCell>
									<TableCell>
										<CertificateStatusIcons status={c.status} />
									</TableCell>
									<TableCell className="text-muted-foreground">{formatDate(c.expiresAt)}</TableCell>
									<TableCell className={cn("px-6", STICKY_ACTIONS)}>
										<div className="flex items-center justify-end gap-4">
											{c.issuanceId !== undefined && (
												<Button
													variant="link"
													className="h-auto px-0"
													nativeButton={false}
													render={
														<Link
															to="/certificates/issuance/$issuanceId"
															params={{ issuanceId: c.issuanceId }}
															aria-label={`Continue the draft for ${c.name}`}
														/>
													}
												>
													Continue
												</Button>
											)}
											{canApprove && (state === "pending_approval" || state === "rejected") && (
												<ApproveCertificatesDialog
													count={1}
													isPending={isReviewing(c.id, "approve")}
													onApprove={() => handleReview("approve", [c.id])}
													trigger={
														<Button
															variant="link"
															className="h-auto px-0 text-success"
															aria-label={`Approve ${c.name}`}
															disabled={review.isPending}
														>
															Approve
														</Button>
													}
												/>
											)}
											{canApprove && (state === "pending_approval" || state === "issued") && (
												<RejectCertificatesDialog
													count={1}
													issuedCount={state === "issued" ? 1 : 0}
													isPending={isReviewing(c.id, "reject")}
													onReject={(reason) => handleReview("reject", [c.id], reason)}
													trigger={
														<Button
															variant="link"
															className="h-auto px-0 text-destructive"
															aria-label={`Reject ${c.name}`}
															disabled={review.isPending}
														>
															Reject
														</Button>
													}
												/>
											)}
											{c.issuanceId === undefined && (
												<Button
													variant="link"
													className="h-auto px-0"
													nativeButton={false}
													render={<Link to="/certificates/$certificateId" params={{ certificateId: c.id }} />}
												>
													View
												</Button>
											)}
										</div>
									</TableCell>
								</AnimatedTableRow>
							);
						})}
					</TableBody>
				</Table>
			</Card>
			{/* sticky to the scroll area's bottom; its own height keeps the last row reachable */}
			<div className="sticky bottom-6 z-20 mt-4 flex justify-center">
				<AnimatePresence>
					{selected.length > 0 && (
						<CertificateBulkActions
							selectedIds={selected.map((c) => c.id)}
							isAllSelected={isAllSelected}
							approvableIds={approvableIds}
							rejectableIds={rejectable.map((c) => c.id)}
							rejectableIssuedCount={rejectable.filter((c) => c.status.state === "issued").length}
							rejectedIds={rejectedIds}
							canApprove={canApprove}
							reviewing={review.isPending ? review.variables.action : null}
							onReview={handleReview}
							onClear={clearSelection}
							canDelete={canDelete}
							deletableIds={deletableIds}
							isDeleting={deleteCertificates.isPending}
							onDelete={handleDelete}
						/>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}
