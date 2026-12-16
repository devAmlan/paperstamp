import { Link } from "@tanstack/react-router";
import { LoaderCircleIcon, Trash2Icon } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { type ReactNode, useState } from "react";
import { toast } from "@/lib/toast";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { AnimatedTableRow } from "@/components/shared/animated-table-row";
import { BulkActionBar } from "@/components/shared/bulk-action-bar";
import { SelectAllBanner } from "@/components/shared/select-all-banner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDeleteRecipients } from "@/features/recipients/api/recipient-mutations";
import {
	MAX_RECIPIENT_SELECTION,
	useSelectAllRecipients,
} from "@/features/recipients/hooks/use-select-all-recipients";
import type { RecipientListParams } from "@/features/recipients/list-search";
import type { Recipient } from "@/features/recipients/schemas";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/format-date";
import { cn } from "@/lib/utils";

type RecipientTableProps = {
	recipients: Recipient[];
	/** recipients matching the filters across all pages */
	total?: number;
	/** the list's query, for "Select all N recipients" */
	params?: RecipientListParams;
};

/** Column headings; `children` is the select-all checkbox. */
function RecipientTableHeader({ children }: { children: ReactNode }) {
	return (
		<TableHeader className="bg-muted/40">
			<TableRow>
				<TableHead className="w-12 px-6">
					{children}
				</TableHead>
				<TableHead>Recipient Name</TableHead>
				<TableHead>Email</TableHead>
				<TableHead>Added</TableHead>
				<TableHead>Last Certified</TableHead>
				<TableHead>Certificates</TableHead>
				<TableHead className="px-6 text-right">Action</TableHead>
			</TableRow>
		</TableHeader>
	);
}

/** rows shown while the first page loads */
const SKELETON_ROWS = 10;
/** widths of typical values: name, email, added, last certified, certificates */
const SKELETON_WIDTHS = ["w-28", "w-44", "w-24", "w-25", "w-6"];

/** The table while its recipients load. */
export function RecipientTableSkeleton() {
	return (
		<div className="p-6">
			<Card className="gap-0 py-0">
				<Table>
					<RecipientTableHeader>
						<Checkbox aria-label="Select all recipients" disabled />
					</RecipientTableHeader>
					<TableBody>
						{Array.from({ length: SKELETON_ROWS }, (_, row) => (
							<TableRow key={row}>
								<TableCell className="px-6">
									<Skeleton className="size-4 rounded-[4px]" />
								</TableCell>
								{SKELETON_WIDTHS.map((width) => (
									<TableCell key={width}>
										<Skeleton className={cn("my-0.5 h-4", width)} />
									</TableCell>
								))}
								<TableCell className="px-6">
									<Skeleton className="ml-auto h-4 w-9" />
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</Card>
		</div>
	);
}

export function RecipientTable({ recipients, total = recipients.length, params }: RecipientTableProps) {
	const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(new Set());
	const allMatching = useSelectAllRecipients(params);
	// only rows still visible count: a filter change can hide selected rows
	const pageSelected = recipients.filter((r) => selectedIds.has(r.id));
	const isPageSelected = recipients.length > 0 && pageSelected.length === recipients.length;
	const selected = allMatching.recipients ?? pageSelected;
	const isAllSelected = allMatching.recipients !== null || (isPageSelected && total <= recipients.length);
	const isSomeSelected = pageSelected.length > 0 && !isPageSelected;
	const canSelectMore = isPageSelected && allMatching.recipients === null && total > recipients.length;
	const { activeWorkspace } = useSession();
	const canDelete = useCan()("recipient.delete");
	const deleteRecipients = useDeleteRecipients(activeWorkspace.id);

	function clearSelection() {
		setSelectedIds(new Set());
		allMatching.clear();
	}

	function handleToggleAll(checked: boolean) {
		allMatching.clear();
		setSelectedIds(checked ? new Set(recipients.map((r) => r.id)) : new Set());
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

	function handleDelete() {
		deleteRecipients.mutate(
			selected.map((r) => r.id),
			{
				onSuccess: ({ deletedRecipients, deletedCertificates }) => {
					clearSelection();
					toast.success(
						`${deletedRecipients === 1 ? "1 recipient" : `${deletedRecipients} recipients`} and ${
							deletedCertificates === 1 ? "1 certificate" : `${deletedCertificates} certificates`
						} deleted`,
					);
				},
				onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't delete the recipients. Please try again."),
			},
		);
	}

	const certificateTotal = selected.reduce((sum, r) => sum + r.certificateCount, 0);

	return (
		<div className="flex flex-col gap-3 p-6">
			<Card className="gap-0 py-0">
				{(canSelectMore || allMatching.recipients) && (
					<SelectAllBanner
						plural="recipients"
						pageCount={recipients.length}
						total={total}
						allCount={allMatching.recipients?.length ?? null}
						max={MAX_RECIPIENT_SELECTION}
						isLoading={allMatching.isLoading}
						onSelectAll={() => void allMatching.selectAll(total)}
						onClear={clearSelection}
					/>
				)}
				<Table>
					<RecipientTableHeader>
						<Checkbox
							aria-label="Select all recipients"
							checked={isPageSelected}
							indeterminate={isSomeSelected}
							onCheckedChange={handleToggleAll}
						/>
					</RecipientTableHeader>
					<TableBody>
						{recipients.map((r, index) => {
							const isSelected = selectedIds.has(r.id);
							return (
								<AnimatedTableRow key={r.id} index={index} data-state={isSelected ? "selected" : undefined}>
									<TableCell className="px-6">
										<Checkbox
											aria-label={`Select ${r.name}`}
											checked={isSelected}
											onCheckedChange={(checked) => handleToggle(r.id, checked)}
										/>
									</TableCell>
									<TableCell className="font-medium">{r.name}</TableCell>
									<TableCell className="text-muted-foreground">{r.email}</TableCell>
									<TableCell>{formatDate(r.createdAt)}</TableCell>
									<TableCell>{formatDate(r.lastCertifiedAt ?? undefined)}</TableCell>
									<TableCell className="tabular-nums">{r.certificateCount}</TableCell>
									<TableCell className="px-6 text-right">
										<Button
											variant="link"
											className="h-auto px-0"
											aria-label={`View ${r.name}`}
											nativeButton={false}
											render={<Link to="/recipients/$recipientId" params={{ recipientId: r.id }} />}
										>
											View
										</Button>
									</TableCell>
								</AnimatedTableRow>
							);
						})}
					</TableBody>
				</Table>
			</Card>
			{/* sticky to the scroll area's bottom, like All Certificates */}
			<div className="sticky bottom-6 z-20 mt-1 flex justify-center">
				<AnimatePresence>
					{selected.length > 0 && (
						<BulkActionBar
							label="Selected recipients actions"
							count={isAllSelected ? `All (${selected.length})` : selected.length}
							onClear={clearSelection}
						>
							{canDelete && (
								<ConfirmDeleteDialog
									title={selected.length === 1 ? "Delete this recipient?" : `Delete ${selected.length} recipients?`}
									description={`Their ${certificateTotal === 1 ? "certificate" : `${certificateTotal} certificates`} will be deleted too and their verification pages stop working. Deleted certificates still count toward your plan's usage. This can't be undone.`}
									onConfirm={handleDelete}
									trigger={
										<Button
											variant="ghost"
											size="sm"
											aria-label="Delete"
											disabled={deleteRecipients.isPending}
											className="text-destructive hover:bg-destructive/10 hover:text-destructive"
										>
											{deleteRecipients.isPending ? <LoaderCircleIcon className="animate-spin" /> : <Trash2Icon />}{" "}
											<span className="hidden sm:inline">
												{deleteRecipients.isPending ? "Deleting…" : "Delete"}
											</span>
										</Button>
									}
								/>
							)}
						</BulkActionBar>
					)}
				</AnimatePresence>
			</div>
		</div>
	);
}
