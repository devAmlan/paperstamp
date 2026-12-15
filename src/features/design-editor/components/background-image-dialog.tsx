import { type ReactElement, useState } from "react";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { UploadButton } from "@/features/design-editor/components/upload-button";
import { UploadGrid } from "@/features/design-editor/components/upload-grid";
import type { PageSize, Upload } from "@/features/design-editor/editor-store";

type BackgroundImageDialogProps = {
	page: PageSize;
	/** upload id of the current background, if any */
	currentUploadId: string | undefined;
	onPick: (upload: Upload) => void;
	trigger: ReactElement;
};

/** Picks the page background from the workspace's uploads, or uploads a new one. */
export function BackgroundImageDialog({ page, currentUploadId, onPick, trigger }: BackgroundImageDialogProps) {
	const [isOpen, setIsOpen] = useState(false);

	function pick(upload: Upload) {
		onPick(upload);
		setIsOpen(false);
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={trigger} />
			<DialogContent className="flex max-h-[calc(100dvh-4rem)] flex-col sm:max-w-lg">
				<DialogHeader>
					<DialogTitle>Background image</DialogTitle>
					<DialogDescription>
						Covers the whole page, behind everything else. Best at {page.width} × {page.height} px or
						larger; other proportions are cropped to fit.
					</DialogDescription>
				</DialogHeader>
				<div className="flex min-h-0 flex-col gap-6 overflow-y-auto px-8 pb-8">
					<UploadButton onUploaded={pick} />
					<UploadGrid
						usedUploadIds={new Set(currentUploadId === undefined ? [] : [currentUploadId])}
						onUse={pick}
						itemLabel={(upload) => `Use ${upload.name} as the background`}
						className="grid-cols-3"
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}
