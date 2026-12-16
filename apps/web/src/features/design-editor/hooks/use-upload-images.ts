import { useState } from "react";
import { useUploadImage } from "@/features/design-editor/api/asset-queries";
import type { Upload } from "@/features/design-editor/editor-store";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { readImageFile } from "@/lib/read-image-file";
import { toast } from "@/lib/toast";

/** Uploads picked image files to the workspace one by one, reporting each failure in a toast. */
export function useUploadImages(onUploaded: (upload: Upload) => void): {
	isUploading: boolean;
	upload: (files: FileList | readonly File[] | null) => Promise<void>;
} {
	const { activeWorkspace } = useSession();
	const uploadImage = useUploadImage(activeWorkspace.id);
	const [isUploading, setIsUploading] = useState(false);

	async function upload(files: FileList | readonly File[] | null) {
		if (!files || files.length === 0) return;
		setIsUploading(true);
		for (const file of files) {
			// quick check here; the server checks the bytes again
			const result = await readImageFile(file);
			if (!result.ok) {
				toast.error(`${file.name}: ${result.error}`);
				continue;
			}
			URL.revokeObjectURL(result.image.url);
			try {
				onUploaded(await uploadImage.mutateAsync(file));
			} catch (e) {
				toast.error(`${file.name}: ${isApiError(e) ? e.message : "Couldn't upload it. Please try again."}`);
			}
		}
		setIsUploading(false);
	}

	return { isUploading, upload };
}
