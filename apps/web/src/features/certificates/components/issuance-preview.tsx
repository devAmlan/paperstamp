import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CircleCheckIcon, FileDownIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { CertificateImage } from "@/components/shared/certificate-image";
import { DatePicker } from "@/components/shared/date-picker";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { certificateKeys } from "@/features/certificates/api/certificate-queries";
import { useIssuanceMutations } from "@/features/certificates/api/issuance-mutations";
import {
	issuanceJobQueryOptions,
	issuancePreviewUrl,
	issuanceRowsQueryOptions,
} from "@/features/certificates/api/issuance-queries";
import type { Issuance, IssuanceRow } from "@/features/certificates/schemas";
import { isApiError } from "@/lib/api-client";
import { useCan } from "@/hooks/use-can";
import { workspaceKeys } from "@/lib/workspace";

/** Today as `YYYY-MM-DD` (UTC), matching how the API reads dates. */
function todayIso(): string {
	return new Date().toISOString().slice(0, 10);
}

function rowLabel(row: IssuanceRow, issuance: Issuance): string {
	const valueOf = (attribute: string) => {
		const column = issuance.columns.find((c) => c.attribute === attribute);
		return column ? (row.values[column.id] ?? "") : "";
	};
	return `${valueOf("[recipient.name]")} · ${valueOf("[recipient.email]")}`;
}

type IssuancePreviewProps = { issuance: Issuance; workspaceId: string };

/** Step 2: preview a recipient's certificate, choose dates and issue; then follow the job. */
export function IssuancePreview({ issuance, workspaceId }: IssuancePreviewProps) {
	return issuance.status === "draft" ? (
		<IssueForm issuance={issuance} workspaceId={workspaceId} />
	) : (
		<JobProgress issuance={issuance} workspaceId={workspaceId} />
	);
}

/** recipients offered in the preview picker; not a paged list */
const PREVIEW_ROWS = 100;

function IssueForm({ issuance, workspaceId }: IssuancePreviewProps) {
	const validRows = useQuery(issuanceRowsQueryOptions(workspaceId, issuance.id, { limit: PREVIEW_ROWS, offset: 0 }, "valid"));
	const m = useIssuanceMutations(workspaceId, issuance.id);
	const [rowId, setRowId] = useState<string>();
	const [issueDate, setIssueDate] = useState(todayIso);
	const [expirationDate, setExpirationDate] = useState("");
	// one key per issue attempt; reused if the request is retried, so it can never issue twice
	const [idempotencyKey] = useState(() => crypto.randomUUID());
	const rows = validRows.data?.data ?? [];
	const selected = rows.find((r) => r.id === rowId) ?? rows[0];
	const skipped = issuance.rowCount - issuance.validRowCount;
	const can = useCan();
	// people who can approve issue directly; everyone else's certificates wait for approval
	const needsApproval = !can("certificate.approve");
	const canExport = can("certificate.export");
	const noun = issuance.validRowCount === 1 ? "certificate" : "certificates";
	const expirationError = expirationDate !== "" && expirationDate <= issueDate;

	function handleIssue() {
		m.issue.mutate({ key: idempotencyKey, issueDate, expirationDate: expirationDate || null });
	}

	if (issuance.validRowCount === 0) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
				<TriangleAlertIcon className="size-10 text-amber-500" />
				<p className="max-w-sm text-muted-foreground">
					There are no valid recipients yet. Go back and fix the highlighted rows before issuing.
				</p>
				<Button
					variant="outline"
					nativeButton={false}
					render={<Link to="/certificates/issuance/$issuanceId" params={{ issuanceId: issuance.id }} />}
				>
					Back to recipients
				</Button>
			</div>
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="grid gap-6 p-6 lg:grid-cols-[1fr_22rem]">
				<Card className="gap-4 p-4">
					<div className="flex flex-wrap items-center gap-3">
						<Label htmlFor="preview-recipient" className="shrink-0">
							Preview for
						</Label>
						<Select value={selected?.id ?? null} onValueChange={(v) => typeof v === "string" && setRowId(v)}>
							<SelectTrigger id="preview-recipient" className="min-w-64 flex-1">
								<SelectValue>{() => (selected ? rowLabel(selected, issuance) : "Loading recipients…")}</SelectValue>
							</SelectTrigger>
							<SelectContent>
								{rows.map((r) => (
									<SelectItem key={r.id} value={r.id}>
										{rowLabel(r, issuance)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						{selected && canExport && (
							<Button
								variant="outline"
								size="sm"
								nativeButton={false}
								render={<a href={issuancePreviewUrl(issuance.id, selected.id, "pdf")} target="_blank" rel="noreferrer" />}
							>
								<FileDownIcon /> PDF
							</Button>
						)}
					</div>
					{selected ? (
						<CertificateImage
							key={selected.id}
							src={issuancePreviewUrl(issuance.id, selected.id, "png")}
							alt={`Certificate preview for ${rowLabel(selected, issuance)}`}
						/>
					) : (
						<Skeleton className="aspect-[1123/794] w-full rounded-md" />
					)}
					<p className="text-xs text-muted-foreground">
						The certificate ID shown is a sample; each certificate gets its own code when issued.
					</p>
				</Card>
				<Card className="h-fit gap-5 p-5">
					<div className="flex flex-col gap-1">
						<h2 className="text-lg font-semibold">{needsApproval ? "Send for approval" : "Issue certificates"}</h2>
						<p className="text-sm text-muted-foreground">
							{issuance.validRowCount} {noun} will be {needsApproval ? "sent to the workspace owner for approval" : "issued"}
							{skipped > 0 && `; ${skipped} recipient(s) with issues will be skipped`}.
							{needsApproval && " They're issued once the owner approves them."}
						</p>
					</div>
					<div className="flex flex-col gap-2">
						<Label>Issue date</Label>
						<DatePicker value={issueDate} onChange={(v) => setIssueDate(v || todayIso())} />
					</div>
					<div className="flex flex-col gap-2">
						<Label>Expiration date (optional)</Label>
						<DatePicker value={expirationDate} onChange={setExpirationDate} placeholder="No expiration" />
						{expirationError && <p className="text-sm text-destructive">Must be after the issue date.</p>}
						<p className="text-xs text-muted-foreground">Applies to recipients without their own expiry date.</p>
					</div>
					{m.issue.isError && (
						<p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
							{isApiError(m.issue.error) ? m.issue.error.message : "Couldn't issue the certificates. Please try again."}
						</p>
					)}
					<LoadingButton
						isLoading={m.issue.isPending}
						loadingText={needsApproval ? "Sending…" : "Issuing…"}
						disabled={expirationError}
						onClick={handleIssue}
					>
						{needsApproval ? "Send" : "Issue"} {issuance.validRowCount} {noun}
						{needsApproval && " for approval"}
					</LoadingButton>
				</Card>
			</div>
		</div>
	);
}

function JobProgress({ issuance, workspaceId }: IssuancePreviewProps) {
	const queryClient = useQueryClient();
	const job = useQuery(issuanceJobQueryOptions(workspaceId, issuance.id));
	const status = job.data?.status;

	// sync with the server job: once it finishes, lists and the usage meter are out of date
	useEffect(() => {
		if (status !== "succeeded" && status !== "failed") return;
		void queryClient.invalidateQueries({ queryKey: certificateKeys.lists(workspaceId) });
		void queryClient.invalidateQueries({ queryKey: workspaceKeys.all });
	}, [status, queryClient, workspaceId]);

	if (job.isPending) return <Skeleton className="m-6 h-40 rounded-xl" />;
	if (job.isError || !job.data) {
		return (
			<div role="alert" className="flex flex-1 items-center justify-center gap-3 p-6 text-sm">
				Couldn't load the issuing progress.
				<Button variant="outline" size="sm" onClick={() => void job.refetch()}>
					Try again
				</Button>
			</div>
		);
	}

	const { total, processed, errors } = job.data;
	const percent = total === 0 ? 100 : Math.round((processed / total) * 100);

	return (
		<div className="flex flex-1 items-start justify-center overflow-y-auto p-6">
			<Card className="w-full max-w-lg gap-5 p-6">
				{status === "succeeded" ? (
					<div className="flex flex-col items-center gap-3 text-center">
						<CircleCheckIcon className="size-12 text-emerald-500" />
						<h2 className="text-xl font-semibold">
							{processed} {processed === 1 ? "certificate" : "certificates"}{" "}
							{issuance.requiresApproval ? "sent for approval" : "issued"}
						</h2>
						{issuance.requiresApproval && (
							<p className="text-sm text-muted-foreground">
								The workspace owner will review them. They're issued, and their verification pages go live, once
								approved.
							</p>
						)}
						{issuance.rowCount > total && (
							<p className="text-sm text-muted-foreground">
								{issuance.rowCount - total} recipient(s) with issues were skipped.
							</p>
						)}
						<Button
							nativeButton={false}
							render={<Link to="/certificates" search={{ templateId: [issuance.certificateTemplateId] }} />}
						>
							View certificates
						</Button>
					</div>
				) : status === "failed" ? (
					<div className="flex flex-col items-center gap-3 text-center">
						<TriangleAlertIcon className="size-12 text-destructive" />
						<h2 className="text-xl font-semibold">Issuing stopped</h2>
						<p className="text-sm text-muted-foreground">
							{processed} of {total} certificates were issued before it stopped.
						</p>
						{errors.map((e) => (
							<p key={e} className="text-sm text-destructive">
								{e}
							</p>
						))}
					</div>
				) : (
					<div className="flex flex-col gap-3">
						<h2 className="text-lg font-semibold">
							{issuance.requiresApproval ? "Sending for approval…" : "Issuing certificates…"}
						</h2>
						<div
							role="progressbar"
							aria-label="Issuing progress"
							aria-valuemin={0}
							aria-valuemax={100}
							aria-valuenow={percent}
							className="h-2 overflow-hidden rounded-full bg-muted"
						>
							<div className="h-full rounded-full bg-primary-strong transition-[width]" style={{ width: `${percent}%` }} />
						</div>
						<p className="text-sm text-muted-foreground">
							{processed} of {total} done. You can leave this page; this continues in the background.
						</p>
					</div>
				)}
			</Card>
		</div>
	);
}
