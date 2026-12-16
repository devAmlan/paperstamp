import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { DownloadIcon, FolderIcon, InfoIcon, LoaderCircleIcon, TriangleAlertIcon, UploadIcon } from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { useStartIssuance, useStartSpreadsheetIssuance } from "@/features/certificates/api/issuance-mutations";
import { starterColumnsQueryOptions } from "@/features/certificates/api/issuance-queries";
import {
	MAX_SPREADSHEET_ROWS,
	parseSpreadsheet,
	SPREADSHEET_ACCEPT,
	SpreadsheetError,
} from "@/features/certificates/spreadsheet/parse-spreadsheet";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

/** a CSV field, quoted when it holds a comma, quote or line break */
function csvField(value: string): string {
	return /[",\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/**
 * The spreadsheet template, built in the browser: a header row with the same columns as manual
 * entry (header only, so no example row gets issued by accident). Upload maps headers back to
 * attributes by their titles.
 */
function templateHref(titles: readonly string[]): string {
	const csv = `${titles.map(csvField).join(",")}\r\n`;
	return `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
}

/** Shown when the template can't be downloaded: how to name the columns of your own spreadsheet. */
function ColumnNamesHint() {
	return (
		<div role="note" className="mt-4 flex w-full max-w-2xl gap-3 rounded-lg border bg-muted/30 p-4 text-sm">
			<InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
			<div className="flex flex-col gap-1.5">
				<p className="font-medium">You can still use your own spreadsheet</p>
				<p className="text-muted-foreground">
					Put the column names in the first row: <strong className="text-foreground">Recipient Name</strong>{" "}
					and <strong className="text-foreground">Recipient Email</strong>, plus one column for each attribute
					on your design, named like the attribute (for example “Course Level”). Columns that don't match
					can be mapped after upload.
				</p>
			</div>
		</div>
	);
}

/** Step 1 of a spreadsheet issuance: pick a file, which creates the draft and opens the mapping table. */
export function SpreadsheetUpload({ templateId }: { templateId?: string }) {
	if (!templateId) {
		return (
			<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
				<p className="max-w-sm text-muted-foreground">Choose a certificate template to issue certificates from.</p>
				<IssueCertificatesButton>Issue Certificates</IssueCertificatesButton>
			</div>
		);
	}
	return <UploadPanel templateId={templateId} />;
}

function UploadPanel({ templateId }: { templateId: string }) {
	const { activeWorkspace } = useSession();
	const navigate = useNavigate();
	const inputRef = useRef<HTMLInputElement>(null);
	const [isReading, setIsReading] = useState(false);
	const [isDragging, setIsDragging] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const startSpreadsheet = useStartSpreadsheetIssuance(activeWorkspace.id);
	const startManual = useStartIssuance(activeWorkspace.id);
	const starterColumns = useQuery(starterColumnsQueryOptions(activeWorkspace.id, templateId));
	const isBusy = isReading || startSpreadsheet.isPending;

	async function handleFile(file: File | undefined) {
		if (!file || isBusy) return;
		setError(null);
		setIsReading(true);
		try {
			const data = await parseSpreadsheet(file);
			setIsReading(false);
			const issuance = await startSpreadsheet.mutateAsync({ certificateTemplateId: templateId, data });
			void navigate({ to: "/certificates/issuance/$issuanceId", params: { issuanceId: issuance.id } });
		} catch (e) {
			setError(
				e instanceof SpreadsheetError || isApiError(e)
					? e.message
					: "Couldn't upload the spreadsheet. Please try again.",
			);
		} finally {
			setIsReading(false);
			if (inputRef.current) inputRef.current.value = "";
		}
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		setIsDragging(false);
		void handleFile(event.dataTransfer.files[0]);
	}

	function handleSwitchToManual() {
		startManual.mutate(
			{ certificateTemplateId: templateId, method: "manual", hasConsent: true },
			{
				onSuccess: (issuance) =>
					void navigate({ to: "/certificates/issuance/$issuanceId", params: { issuanceId: issuance.id } }),
				onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't start issuing. Please try again."),
			},
		);
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 py-12">
			<div
				onDragOver={(e) => {
					e.preventDefault();
					setIsDragging(true);
				}}
				onDragLeave={() => setIsDragging(false)}
				onDrop={handleDrop}
				className={cn(
					"w-full max-w-2xl overflow-hidden rounded-2xl border border-dashed transition-colors",
					isDragging && "border-primary bg-primary/15",
				)}
			>
				<div className="flex flex-col items-center gap-3 bg-muted/30 px-6 py-10 text-center" aria-live="polite">
					{isBusy ? (
						<LoaderCircleIcon className="size-14 animate-spin text-muted-foreground/50" strokeWidth={1} />
					) : (
						<FolderIcon className="size-14 text-muted-foreground/30" strokeWidth={1} />
					)}
					<p className="mt-2 text-sm font-medium">
						{isReading
							? "Reading your spreadsheet…"
							: startSpreadsheet.isPending
								? "Adding recipients…"
								: "Upload a spreadsheet with recipients’ data from your computer, or drop it here"}
					</p>
					<p className="text-xs text-muted-foreground">
						CSV or XLSX, first row as headers, up to {MAX_SPREADSHEET_ROWS.toLocaleString()} recipients
					</p>
					{error && (
						<p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
							<TriangleAlertIcon className="size-4 shrink-0" /> {error}
						</p>
					)}
				</div>
				<div className="grid grid-cols-2 divide-x border-t border-dashed">
					{starterColumns.isSuccess ? (
						<Button
							variant="ghost"
							className="h-14 rounded-none"
							nativeButton={false}
							render={
								<a
									href={templateHref(starterColumns.data.columns.map((c) => c.title))}
									download="recipients-template.csv"
								/>
							}
						>
							<DownloadIcon /> Get Spreadsheet Template
						</Button>
					) : (
						<Button
							variant="ghost"
							className="h-14 rounded-none"
							disabled={starterColumns.isPending}
							onClick={() => void starterColumns.refetch()}
						>
							{starterColumns.isPending ? (
								<>
									<LoaderCircleIcon className="animate-spin" /> Preparing Template…
								</>
							) : (
								<>
									<TriangleAlertIcon /> Couldn't load template. Retry
								</>
							)}
						</Button>
					)}
					<Button variant="ghost" className="h-14 rounded-none" disabled={isBusy} onClick={() => inputRef.current?.click()}>
						<UploadIcon /> Upload Recipients List
					</Button>
					<input
						ref={inputRef}
						type="file"
						accept={SPREADSHEET_ACCEPT}
						className="hidden"
						onChange={(e) => void handleFile(e.target.files?.[0])}
					/>
				</div>
			</div>
			{starterColumns.isError && <ColumnNamesHint />}
			<p className="mt-6 text-sm">
				or{" "}
				<Button
					variant="link"
					className="h-auto p-0"
					disabled={startManual.isPending || isBusy}
					onClick={handleSwitchToManual}
				>
					Switch to manual recipient upload
				</Button>
			</p>
		</div>
	);
}
