import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { CertificateImage } from "@/components/shared/certificate-image";
import { ListPagination } from "@/components/shared/list-pagination";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Sheet,
	SheetClose,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
	ApproveCertificatesDialog,
	CertificateStatusIcons,
	certificatePreviewPath,
	RejectCertificatesDialog,
	toIssuedCertificate,
	useReviewWithUndo,
} from "@/features/certificates";
import { type Activity, type ActivityAction, activityCertificatesQueryOptions } from "@/features/activity/api/activity-queries";
import { useSession } from "@/hooks/use-session";
import { apiUrl } from "@/lib/api-client";
import type { IssuedCertificate } from "@/lib/certificate-types";
import { formatDate } from "@/lib/format-date";
import { DEFAULT_PAGE_SIZE, type PageSize } from "@/lib/pagination";
import { workspaceKeys } from "@/lib/workspace";

type ActivityReviewSheetProps = {
	activity: Activity;
	/** who sent them, as the feed shows it */
	who: string;
	pendingAction: ActivityAction | undefined;
	onAction: (action: ActivityAction, reason?: string) => Promise<void>;
};

function plural(count: number): string {
	return count === 1 ? "1 certificate" : `${count} certificates`;
}

/**
 * Lets an owner go through the certificates waiting for approval (a table with a preview of the
 * highlighted one) and approve or reject the ticked ones, or the whole batch when none are ticked.
 */
export function ActivityReviewSheet({ activity, who, pendingAction, onAction }: ActivityReviewSheetProps) {
	const { activeWorkspace } = useSession();
	const queryClient = useQueryClient();
	const [isOpen, setIsOpen] = useState(false);
	/** ticked certificates, kept across pages */
	const [ticked, setTicked] = useState<ReadonlyMap<string, IssuedCertificate>>(new Map());
	const { review, reviewWithUndo } = useReviewWithUndo(activeWorkspace.id);
	/** bumped after acting on ticked rows: the table starts again from page 1 */
	const [round, setRound] = useState(0);
	const isBusy = pendingAction !== undefined || review.isPending;
	const tickedList = [...ticked.values()];

	function handleOpenChange(open: boolean) {
		if (isBusy) return;
		setIsOpen(open);
		if (!open) setTicked(new Map());
	}

	async function handleAll(action: ActivityAction, reason?: string) {
		await onAction(action, reason);
		handleOpenChange(false);
	}

	async function handleTicked(action: "approve" | "reject", reason?: string) {
		await reviewWithUndo(action, tickedList, reason);
		setTicked(new Map());
		setRound((n) => n + 1);
		// the feed's counts and this batch's list change
		await queryClient.invalidateQueries({ queryKey: workspaceKeys.activity(activeWorkspace.id) });
	}

	const hasTicked = ticked.size > 0;
	const count = hasTicked ? ticked.size : activity.openCount;
	const scope = hasTicked ? "Selected" : "All";

	return (
		<Sheet open={isOpen} onOpenChange={handleOpenChange}>
			<SheetTrigger render={<Button size="sm">Review {activity.openCount}</Button>} />
			<SheetContent className="w-full gap-0 data-[side=right]:sm:max-w-6xl">
				<SheetHeader className="border-b">
					<SheetTitle>Review {plural(activity.openCount)}</SheetTitle>
					<SheetDescription>
						Sent for approval by {who}
						{activity.certificateTemplateName && ` · ${activity.certificateTemplateName}`}. Check them before
						approving: approved certificates are issued and their verification pages go live.
					</SheetDescription>
				</SheetHeader>
				{isOpen && <ReviewBody key={round} activityId={activity.id} ticked={ticked} onTickedChange={setTicked} />}
				<SheetFooter className="flex-row items-center justify-end gap-2 border-t">
					{hasTicked && (
						<span className="mr-auto text-sm text-muted-foreground">
							{ticked.size} selected ·{" "}
							<Button variant="link" className="h-auto p-0" onClick={() => setTicked(new Map())}>
								Clear
							</Button>
						</span>
					)}
					<SheetClose render={<Button variant="ghost" disabled={isBusy} />}>Cancel</SheetClose>
					<RejectCertificatesDialog
						count={count}
						isPending={pendingAction === "reject" || (review.isPending && review.variables.action === "reject")}
						onReject={(reason) => (hasTicked ? handleTicked("reject", reason) : handleAll("reject", reason))}
						trigger={
							<Button variant="outline" disabled={isBusy}>
								Reject {scope} ({count})
							</Button>
						}
					/>
					{hasTicked ? (
						<ApproveCertificatesDialog
							count={count}
							isPending={review.isPending && review.variables.action === "approve"}
							onApprove={() => handleTicked("approve")}
							trigger={<Button disabled={isBusy}>Approve Selected ({count})</Button>}
						/>
					) : (
						<LoadingButton
							isLoading={pendingAction === "approve"}
							loadingText="Approving…"
							disabled={isBusy}
							onClick={() => void handleAll("approve").catch(() => undefined)}
						>
							Approve All ({count})
						</LoadingButton>
					)}
				</SheetFooter>
			</SheetContent>
		</Sheet>
	);
}

type ReviewBodyProps = {
	activityId: string;
	ticked: ReadonlyMap<string, IssuedCertificate>;
	onTickedChange: (ticked: ReadonlyMap<string, IssuedCertificate>) => void;
};

/** the paged table on the left, the highlighted certificate's preview on the right */
function ReviewBody({ activityId, ticked, onTickedChange }: ReviewBodyProps) {
	const { activeWorkspace } = useSession();
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE);
	const certificates = useQuery(
		activityCertificatesQueryOptions(activeWorkspace.id, activityId, {
			limit: pageSize,
			offset: (page - 1) * pageSize,
		}),
	);
	const [highlightedId, setHighlightedId] = useState<string>();

	if (certificates.isPending) {
		return (
			<div className="flex flex-1 flex-col gap-3 p-4" aria-busy>
				{Array.from({ length: 6 }, (_, i) => (
					<Skeleton key={i} className="h-10 rounded-md" />
				))}
			</div>
		);
	}
	if (certificates.isError) {
		return (
			<div role="alert" className="flex flex-1 items-center justify-center gap-3 p-6 text-muted-foreground">
				Couldn't load the certificates.
				<Button variant="outline" size="sm" onClick={() => void certificates.refetch()}>
					Try again
				</Button>
			</div>
		);
	}
	const { data, pagination } = certificates.data;
	if (pagination.total === 0) {
		return (
			<p className="flex flex-1 items-center justify-center p-6 text-center text-muted-foreground">
				Nothing is waiting anymore: someone already reviewed these certificates.
			</p>
		);
	}
	const rows = data.map(toIssuedCertificate);
	const highlighted = data.find((c) => c.id === highlightedId) ?? data[0];
	const tickedOnPage = rows.filter((c) => ticked.has(c.id)).length;
	const isPageTicked = rows.length > 0 && tickedOnPage === rows.length;

	function toggle(certificate: IssuedCertificate, checked: boolean) {
		const next = new Map(ticked);
		if (checked) next.set(certificate.id, certificate);
		else next.delete(certificate.id);
		onTickedChange(next);
	}

	function toggleAll(checked: boolean) {
		const next = new Map(ticked);
		for (const c of rows) {
			if (checked) next.set(c.id, c);
			else next.delete(c.id);
		}
		onTickedChange(next);
	}

	return (
		<div className="grid min-h-0 flex-1 lg:grid-cols-[1fr_24rem]">
			<div className="flex min-h-0 flex-col border-b lg:border-r lg:border-b-0">
				<div className="flex flex-wrap items-center gap-2 border-b px-6 py-3">
					<span className="text-sm">
						<strong>{pagination.total}</strong> {pagination.total === 1 ? "certificate" : "certificates"}
					</span>
					<div className="ml-auto flex items-center gap-2">
						<ListPagination
							page={page}
							pageSize={pageSize}
							total={pagination.total}
							onPageChange={setPage}
							onPageSizeChange={(size) => {
								setPageSize(size);
								setPage(1);
							}}
						/>
					</div>
				</div>
				<div className="min-h-0 flex-1 overflow-y-auto">
					<Table aria-label="Certificates to review">
						<TableHeader className="sticky top-0 z-10 bg-muted/40 backdrop-blur">
							<TableRow>
								<TableHead className="h-11 w-12 px-6">
									<Checkbox
										aria-label="Select all on this page"
										checked={isPageTicked}
										indeterminate={tickedOnPage > 0 && !isPageTicked}
										onCheckedChange={toggleAll}
									/>
								</TableHead>
								<TableHead className="h-11">Name</TableHead>
								<TableHead className="h-11">Email</TableHead>
								<TableHead className="h-11 px-6">Status</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{rows.map((c) => {
								const isHighlighted = c.id === highlighted?.id;
								return (
									<TableRow
										key={c.id}
										data-state={ticked.has(c.id) || isHighlighted ? "selected" : undefined}
										className="cursor-pointer"
										onClick={() => setHighlightedId(c.id)}
									>
										<TableCell className="px-6" onClick={(e) => e.stopPropagation()}>
											<Checkbox
												aria-label={`Select ${c.name}`}
												checked={ticked.has(c.id)}
												onCheckedChange={(checked) => toggle(c, checked)}
											/>
										</TableCell>
										<TableCell className="font-medium">
											{/* the row is clickable; this button makes it keyboard reachable */}
											<button
												type="button"
												aria-pressed={isHighlighted}
												aria-label={`Preview ${c.name}`}
												onClick={() => setHighlightedId(c.id)}
												className="rounded-sm text-left hover:text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
											>
												{c.name}
											</button>
										</TableCell>
										<TableCell className="max-w-56 truncate text-muted-foreground">{c.recipientEmail}</TableCell>
										<TableCell className="px-6">
											<CertificateStatusIcons status={c.status} />
										</TableCell>
									</TableRow>
								);
							})}
						</TableBody>
					</Table>
				</div>
			</div>
			{highlighted && (
				<div className="flex min-h-0 flex-col gap-3 overflow-y-auto p-4">
					<CertificateImage
						key={highlighted.id}
						src={apiUrl(certificatePreviewPath(highlighted.id))}
						alt={`Certificate for ${highlighted.name}`}
					/>
					<dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
						<dt className="text-muted-foreground">Recipient</dt>
						<dd>{highlighted.name}</dd>
						<dt className="text-muted-foreground">Email</dt>
						<dd className="truncate">{highlighted.recipient.email}</dd>
						<dt className="text-muted-foreground">Template</dt>
						<dd>{highlighted.certificateTemplate.name}</dd>
						<dt className="text-muted-foreground">Issue date</dt>
						<dd>{formatDate(toIssuedCertificate(highlighted).createdAt)}</dd>
					</dl>
				</div>
			)}
		</div>
	);
}
