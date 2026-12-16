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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiDownload, isApiError } from "@/lib/api-client";

/** PDF and PNG exports render every certificate, so the API caps them (matches the backend) */
const MAX_RENDERED_EXPORT = 100;

const FILE_TYPES = [
	{ value: "csv", label: "CSV", hint: "Spreadsheet of names, emails, dates and verification links" },
	{ value: "pdf", label: "PDF (ZIP)", hint: "One PDF per certificate, in a ZIP file" },
	{ value: "png", label: "PNG (ZIP)", hint: "One 300 dpi image per certificate, in a ZIP file" },
	{ value: "json", label: "JSON", hint: "The same data as the CSV, for other tools" },
] as const;

type FileType = (typeof FILE_TYPES)[number]["value"];

function isFileType(value: unknown): value is FileType {
	return FILE_TYPES.some((t) => t.value === value);
}

type ExportCertificatesDialogProps = {
	ids: readonly string[];
	trigger: ReactElement;
};

/** Exports the selected certificates as CSV / JSON, or a ZIP of rendered PDFs / PNGs. */
export function ExportCertificatesDialog({ ids, trigger }: ExportCertificatesDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [fileType, setFileType] = useState<FileType>("csv");
	const [isExporting, setIsExporting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const count = ids.length;
	const isRendered = fileType === "pdf" || fileType === "png";
	const tooMany = isRendered && count > MAX_RENDERED_EXPORT;
	const selected = FILE_TYPES.find((t) => t.value === fileType);

	async function handleExport() {
		setError(null);
		setIsExporting(true);
		try {
			await apiDownload("/v1/certificates/bulk-export", `certificates.${isRendered ? "zip" : fileType}`, {
				method: "POST",
				body: { ids, format: fileType },
			});
			setIsOpen(false);
		} catch (e) {
			setError(isApiError(e) ? e.message : "Couldn't export the certificates. Please try again.");
		} finally {
			setIsExporting(false);
		}
	}

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				// keep it open while the file is being generated
				if (!isExporting) setIsOpen(open);
				if (open) setError(null);
			}}
		>
			<DialogTrigger render={trigger} />
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						Export {count} {count === 1 ? "certificate" : "certificates"}
					</DialogTitle>
					<DialogDescription>
						Choose a file type for the selected certificates. The download starts automatically once the export is
						ready.
					</DialogDescription>
				</DialogHeader>
				<div className="flex flex-col gap-5 px-8 pb-8">
					<div className="flex flex-col gap-2">
						<Label htmlFor="export-file-type">File type</Label>
						<Select
							value={fileType}
							onValueChange={(v) => {
								if (isFileType(v)) setFileType(v);
							}}
						>
							<SelectTrigger id="export-file-type" className="w-full" disabled={isExporting}>
								<SelectValue>{selected?.label}</SelectValue>
							</SelectTrigger>
							<SelectContent>
								{FILE_TYPES.map((t) => (
									<SelectItem key={t.value} value={t.value}>
										{t.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<p className="text-xs text-muted-foreground">{selected?.hint}</p>
					</div>
					{tooMany && (
						<p role="alert" className="text-sm text-destructive">
							{fileType.toUpperCase()} exports are limited to {MAX_RENDERED_EXPORT} certificates. Select fewer, or
							choose CSV.
						</p>
					)}
					{isExporting && isRendered && (
						<p role="status" className="text-sm text-muted-foreground">
							Rendering {count} {count === 1 ? "certificate" : "certificates"}… this can take up to a minute.
						</p>
					)}
					{error && (
						<p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
							{error}
						</p>
					)}
				</div>
				<DialogFooter>
					<DialogClose render={<Button variant="outline" disabled={isExporting} />}>Cancel</DialogClose>
					<LoadingButton
						isLoading={isExporting}
						loadingText="Exporting…"
						disabled={tooMany || count === 0}
						onClick={() => void handleExport()}
					>
						Generate Export
					</LoadingButton>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
