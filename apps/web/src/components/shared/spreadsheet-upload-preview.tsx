import { FileSpreadsheetIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type SpreadsheetUploadPreviewProps = { className?: string };

/** Decorative preview of importing recipients from a spreadsheet. */
export function SpreadsheetUploadPreview({ className }: SpreadsheetUploadPreviewProps) {
	return (
		<div aria-hidden className={cn("flex flex-col gap-3 bg-success/10 p-4 text-[10px]", className)}>
			<div className="flex items-center justify-between">
				<span className="text-success">
					Uploading <span className="font-semibold underline">342</span> recipients
				</span>
				<span className="rounded-sm bg-success px-1.5 py-0.5 font-medium text-background">
					Re-Upload File
				</span>
			</div>
			<div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-md border border-success/50 border-dashed bg-success/10">
				<FileSpreadsheetIcon className="size-8 text-success" strokeWidth={1.5} />
				<span className="text-success">
					Processing your <span className="font-semibold underline">spreadsheet</span>…
				</span>
			</div>
		</div>
	);
}
