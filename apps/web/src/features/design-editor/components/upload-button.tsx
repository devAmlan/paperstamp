import { LoaderCircleIcon, UploadIcon } from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import type { Upload } from "@/features/design-editor/editor-store";
import { useUploadImages } from "@/features/design-editor/hooks/use-upload-images";
import { IMAGE_ACCEPT, MAX_IMAGE_MB } from "@/lib/read-image-file";

type UploadButtonProps = {
	/** allow picking several files at once */
	isMultiple?: boolean;
	onUploaded: (upload: Upload) => void;
};

/** "Upload File": picks images and uploads them to the workspace. */
export function UploadButton({ isMultiple = false, onUploaded }: UploadButtonProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const { isUploading, upload } = useUploadImages(onUploaded);
	return (
		<div className="flex flex-col gap-3">
			<Button variant="outline" className="w-full" disabled={isUploading} onClick={() => inputRef.current?.click()}>
				{isUploading ? <LoaderCircleIcon className="animate-spin" /> : <UploadIcon />}{" "}
				{isUploading ? "Uploading…" : "Upload File"}
			</Button>
			<input
				ref={inputRef}
				type="file"
				accept={IMAGE_ACCEPT}
				multiple={isMultiple}
				hidden
				onChange={(e) => {
					void upload(e.currentTarget.files);
					// allow picking the same file again
					e.currentTarget.value = "";
				}}
			/>
			<p className="text-center text-sm text-muted-foreground">
				SVG, PNG, and JPG files up to {MAX_IMAGE_MB} MB
			</p>
		</div>
	);
}
