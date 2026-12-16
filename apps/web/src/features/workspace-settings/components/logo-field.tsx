import { ImageUpIcon, LoaderCircleIcon } from "lucide-react";
import { type DragEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { type Upload, useUploadImages } from "@/features/design-editor";
import { IMAGE_ACCEPT } from "@/lib/read-image-file";
import { cn } from "@/lib/utils";

/** logos shorter than this look blurry on certificate pages and emails */
const RECOMMENDED_MIN_HEIGHT = 200;

type LogoFieldProps = {
	logo: Upload | null;
	onChange: (logo: Upload | null) => void;
	/** replaces clearing the logo right away, e.g. to confirm first */
	onRemove?: () => void;
	/** lets the form wait for an upload before it's submitted */
	onUploadingChange?: (isUploading: boolean) => void;
};

/** Picks the logo; the file is uploaded right away, the workspace uses it once branding is saved. */
export function LogoField({ logo, onChange, onRemove, onUploadingChange }: LogoFieldProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const { isUploading, upload } = useUploadImages(onChange);
	const [isDragOver, setIsDragOver] = useState(false);

	async function handleFile(file: File | undefined) {
		if (!file) return;
		onUploadingChange?.(true);
		await upload([file]);
		onUploadingChange?.(false);
	}

	function handleDrop(e: DragEvent<HTMLElement>) {
		e.preventDefault();
		setIsDragOver(false);
		void handleFile(e.dataTransfer.files[0]);
	}

	const picker = (
		<input
			ref={inputRef}
			type="file"
			accept={IMAGE_ACCEPT}
			hidden
			onChange={(e) => {
				void handleFile(e.currentTarget.files?.[0]);
				e.currentTarget.value = "";
			}}
		/>
	);

	if (!logo) {
		return (
			<div className="flex flex-col gap-2">
				<button
					type="button"
					onClick={() => inputRef.current?.click()}
					onDragOver={(e) => {
						e.preventDefault();
						setIsDragOver(true);
					}}
					onDragLeave={() => setIsDragOver(false)}
					onDrop={handleDrop}
					disabled={isUploading}
					aria-describedby="logo-hint"
					className={cn(
						"flex h-36 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed text-sm text-muted-foreground transition-colors outline-none hover:border-primary/60 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring",
						isDragOver && "border-primary bg-primary/15",
					)}
				>
					{isUploading ? <LoaderCircleIcon className="size-6 animate-spin" /> : <ImageUpIcon className="size-6" />}
					<span>
						<span className="font-medium text-primary">Upload a logo</span> or drag it here
					</span>
				</button>
				<p id="logo-hint" className="text-sm text-muted-foreground">
					SVG, PNG or JPG up to 2 MB. A transparent background and at least {RECOMMENDED_MIN_HEIGHT} px
					height work best.
				</p>
				{picker}
			</div>
		);
	}

	return (
		<div className="flex flex-col gap-3">
			<div className="flex items-center gap-4 rounded-xl border p-3">
				<div className="flex size-24 shrink-0 items-center justify-center rounded-lg bg-paper p-2">
					<img src={logo.url} alt="Issuer logo" className="max-h-full max-w-full object-contain" />
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
					<span className="truncate font-medium">{logo.name}</span>
					<span className="text-muted-foreground">
						{logo.width} × {logo.height} px
					</span>
				</div>
				<div className="flex shrink-0 gap-2">
					<Button variant="outline" size="sm" disabled={isUploading} onClick={() => inputRef.current?.click()}>
						Replace
					</Button>
					<Button variant="ghost" size="sm" disabled={isUploading} onClick={onRemove ?? (() => onChange(null))}>
						Remove
					</Button>
				</div>
			</div>
			{logo.height < RECOMMENDED_MIN_HEIGHT && (
				<p className="text-sm text-muted-foreground">
					This logo is {logo.height} px tall. It may look blurry; {RECOMMENDED_MIN_HEIGHT} px or more is
					recommended.
				</p>
			)}
			{picker}
		</div>
	);
}
