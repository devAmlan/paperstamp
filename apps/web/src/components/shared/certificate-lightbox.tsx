import {
	FlipHorizontal2Icon,
	FlipVertical2Icon,
	RotateCcwIcon,
	RotateCwIcon,
	XIcon,
	ZoomInIcon,
	ZoomOutIcon,
} from "lucide-react";
import { type ReactElement, type ReactNode, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2;
const ZOOM_STEP = 0.25;

type View = { rotation: number; isFlippedX: boolean; isFlippedY: boolean; zoom: number };

const INITIAL_VIEW: View = { rotation: 0, isFlippedX: false, isFlippedY: false, zoom: 1 };

type CertificateLightboxProps = {
	/** accessible dialog title, e.g. "Preview of My design #1" */
	title: string;
	/** element that opens the lightbox, e.g. a Preview button */
	trigger: ReactElement;
	children: ReactNode;
};

/** full-screen certificate viewer with flip, rotate and zoom controls */
export function CertificateLightbox({ title, trigger, children }: CertificateLightboxProps) {
	const [view, setView] = useState<View>(INITIAL_VIEW);
	const scaleX = view.zoom * (view.isFlippedX ? -1 : 1);
	const scaleY = view.zoom * (view.isFlippedY ? -1 : 1);

	function handleOpenChange(isOpen: boolean) {
		if (isOpen) setView(INITIAL_VIEW);
	}

	function zoomBy(delta: number) {
		setView((v) => ({ ...v, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom + delta)) }));
	}

	const controls = [
		{
			label: "Flip vertically",
			icon: <FlipVertical2Icon />,
			onClick: () => setView((v) => ({ ...v, isFlippedY: !v.isFlippedY })),
		},
		{
			label: "Flip horizontally",
			icon: <FlipHorizontal2Icon />,
			onClick: () => setView((v) => ({ ...v, isFlippedX: !v.isFlippedX })),
		},
		{
			label: "Rotate left",
			icon: <RotateCcwIcon />,
			onClick: () => setView((v) => ({ ...v, rotation: v.rotation - 90 })),
		},
		{
			label: "Rotate right",
			icon: <RotateCwIcon />,
			onClick: () => setView((v) => ({ ...v, rotation: v.rotation + 90 })),
		},
		{
			label: "Zoom out",
			icon: <ZoomOutIcon />,
			onClick: () => zoomBy(-ZOOM_STEP),
			isDisabled: view.zoom <= MIN_ZOOM,
		},
		{
			label: "Zoom in",
			icon: <ZoomInIcon />,
			onClick: () => zoomBy(ZOOM_STEP),
			isDisabled: view.zoom >= MAX_ZOOM,
		},
	];

	return (
		<Dialog onOpenChange={handleOpenChange}>
			<DialogTrigger render={trigger} />
			<DialogContent
				showCloseButton={false}
				className="inset-0 top-0 left-0 flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col items-center justify-center gap-6 overflow-hidden rounded-none bg-scrim p-6 ring-0 sm:max-w-none"
			>
				<DialogTitle className="sr-only">{title}</DialogTitle>
				<DialogClose
					render={
						<Button
							variant="secondary"
							size="icon"
							aria-label="Close preview"
							className="absolute top-4 right-4 rounded-full"
						/>
					}
				>
					<XIcon />
				</DialogClose>
				<div className="flex min-h-0 w-full flex-1 items-center justify-center">
					<div
						className="w-[min(28rem,calc((100dvh-10rem)*0.707))] transition-transform duration-200 ease-out motion-reduce:transition-none"
						style={{ transform: `rotate(${view.rotation}deg) scale(${scaleX}, ${scaleY})` }}
					>
						{children}
					</div>
				</div>
				<div
					role="toolbar"
					aria-label="Preview controls"
					className="flex shrink-0 items-center gap-1 rounded-2xl bg-muted/90 p-2 backdrop-blur"
				>
					{controls.map((c) => (
						<Button
							key={c.label}
							variant="ghost"
							size="icon"
							aria-label={c.label}
							disabled={c.isDisabled}
							onClick={c.onClick}
						>
							{c.icon}
						</Button>
					))}
				</div>
			</DialogContent>
		</Dialog>
	);
}
