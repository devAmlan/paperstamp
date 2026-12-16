import { UploadButton } from "@/features/design-editor/components/upload-button";
import { UploadGrid } from "@/features/design-editor/components/upload-grid";
import type { Upload } from "@/features/design-editor/editor-store";

type UploadsPanelProps = {
	usedUploadIds: ReadonlySet<string>;
	/** a new file was uploaded: place it on the page */
	onUpload: (upload: Upload) => void;
	/** an existing upload was clicked: place another copy on the page */
	onUse: (upload: Upload) => void;
};

/** Uploads images to the workspace (kept on the server) and lists the ones uploaded before. */
export function UploadsPanel({ usedUploadIds, onUpload, onUse }: UploadsPanelProps) {
	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4 font-medium">Uploads</div>
			<div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
				<UploadButton isMultiple onUploaded={onUpload} />
				<UploadGrid
					usedUploadIds={usedUploadIds}
					onUse={onUse}
					itemLabel={(upload) => `Add ${upload.name} to the design`}
				/>
			</div>
		</>
	);
}
