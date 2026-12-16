import { EyeIcon, ImageIcon, InfoIcon, LockIcon, LockOpenIcon, Redo2Icon, Trash2Icon, Undo2Icon } from "lucide-react";
import { useParams } from "@tanstack/react-router";
import { useRef } from "react";
import { ConfirmPopover } from "@/components/shared/confirm-popover";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { assetFileUrl, useDeleteUpload } from "@/features/design-editor/api/asset-queries";
import { BUILT_IN_ATTRIBUTES } from "@/features/design-editor/attributes";
import { AlignmentGuides } from "@/features/design-editor/components/alignment-guides";
import { BackgroundColors } from "@/features/design-editor/components/background-colors";
import { BackgroundImageDialog } from "@/features/design-editor/components/background-image-dialog";
import { CanvasElement } from "@/features/design-editor/components/canvas-element";
import { PreviewDialog } from "@/features/design-editor/components/preview-dialog";
import { TextToolbar } from "@/features/design-editor/components/text-toolbar";
import {
	backgroundOf,
	type EditorAction,
	type EditorState,
	type ImageElement,
	isGroupedWith,
	isRequiredElement,
	type PageSize,
} from "@/features/design-editor/editor-store";
import { PAGE_COLOR } from "@/features/design-editor/element-catalog";
import { useAlignmentGuides } from "@/features/design-editor/hooks/use-alignment-guides";
import { useFonts } from "@/features/design-editor/hooks/use-fonts";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import type { Orientation } from "@paperstamp/shared/design-document";

export type PaperSize = "a4" | "letter";

const RATIOS: Record<PaperSize, number> = { a4: 297 / 210, letter: 11 / 8.5 };

export function EditorCanvas({
	orientation,
	paper,
	onPaperChange,
	zoom,
	onZoomChange,
	page,
	state,
	dispatch,
	onUploadDeleted,
	canUndo,
	canRedo,
	onUndo,
	onRedo,
}: {
	orientation: Orientation;
	paper: PaperSize;
	onPaperChange: (p: PaperSize) => void;
	zoom: number;
	onZoomChange: (z: number) => void;
	page: PageSize;
	state: EditorState;
	dispatch: (action: EditorAction) => void;
	/** an upload's stored file was deleted */
	onUploadDeleted: (uploadId: string) => void;
	canUndo: boolean;
	canRedo: boolean;
	onUndo: () => void;
	onRedo: () => void;
}) {
	const pageRef = useRef<HTMLDivElement>(null);
	const attributes = [...BUILT_IN_ATTRIBUTES, ...state.customAttributes];
	const ratio = orientation === "landscape" ? RATIOS[paper] : 1 / RATIOS[paper];
	// 100% zoom = fit the canvas width (landscape) or the same height (portrait)
	const background = backgroundOf(state.elements, page);
	const selected = state.elements.find((e) => e.id === state.selectedId);
	const lockLabel = selected?.isLocked ? "Unlock element" : "Lock element";
	const width = `${orientation === "landscape" ? zoom : zoom / RATIOS[paper] ** 2}%`;
	const { activeWorkspace } = useSession();
	// none while the design is new
	const designId = useParams({ strict: false, select: (params) => params.designId });
	const deleteUpload = useDeleteUpload(activeWorkspace.id);

	useFonts(state.elements);
	const { guides, snapping } = useAlignmentGuides(state.elements, page, pageRef);

	/** whether deleting the background deletes its file: not for built-in artwork or images placed twice */
	function ownsFile({ id, uploadId }: ImageElement): boolean {
		return (
			assetFileUrl(uploadId) !== undefined &&
			!state.elements.some((e) => e.kind === "image" && e.uploadId === uploadId && e.id !== id)
		);
	}

	function deleteBackground(element: ImageElement) {
		dispatch({ type: "remove", id: element.id });
		if (!ownsFile(element)) return;
		deleteUpload.mutate(
			{ id: element.uploadId, isPermanent: true, designId },
			{
				onSuccess: () => onUploadDeleted(element.uploadId),
				onError: (e) =>
					toast.error(
						`Background removed, but its file wasn't deleted. ${isApiError(e) ? e.message : "Please try again."}`,
					),
			},
		);
	}

	return (
		<div className="flex min-w-0 flex-1 flex-col">
			<div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				{selected?.kind === "text" && !selected.isLocked ? (
					<div className="flex min-w-0 items-center gap-1 overflow-x-auto p-1">
						<TextToolbar
							key={selected.id}
							element={selected}
							onChange={(patch) => dispatch({ type: "update", id: selected.id, patch })}
						/>
					</div>
				) : (
					<>
						<BackgroundColors
							background={background}
							onChange={(original, color) => dispatch({ type: "setBackgroundColor", original, color, page })}
						/>
						<BackgroundImageDialog
							page={page}
							currentUploadId={background?.uploadId}
							onPick={(upload) => dispatch({ type: "setBackground", upload, page })}
							trigger={
								<Button variant="ghost">
									<ImageIcon /> {background && background.uploadId !== PAGE_COLOR.id ? "Replace Background" : "Add Background Image"}
								</Button>
							}
						/>
						{background && (
							<>
								<Separator orientation="vertical" className="h-4" />
								<ConfirmPopover
									title="Delete the background?"
									confirmLabel="Delete"
									tone="destructive"
									description={
										ownsFile(background)
											? "The image file is deleted for good, unless another design, an issued certificate or your logo uses it."
											: "It's removed from this design."
									}
									onConfirm={() => deleteBackground(background)}
									trigger={
										<Button variant="ghost" size="icon-sm" aria-label="Delete background" title="Delete background">
											<Trash2Icon />
										</Button>
									}
								/>
							</>
						)}
					</>
				)}
				<Separator orientation="vertical" className="h-4" />
				<Tooltip>
					<TooltipTrigger
						render={
							<Button variant="ghost" size="icon-sm" aria-label="Undo" disabled={!canUndo} onClick={onUndo} />
						}
					>
						<Undo2Icon />
					</TooltipTrigger>
					<TooltipContent>Undo (Ctrl+Z)</TooltipContent>
				</Tooltip>
				<Tooltip>
					<TooltipTrigger
						render={
							<Button variant="ghost" size="icon-sm" aria-label="Redo" disabled={!canRedo} onClick={onRedo} />
						}
					>
						<Redo2Icon />
					</TooltipTrigger>
					<TooltipContent>Redo (Ctrl+Shift+Z)</TooltipContent>
				</Tooltip>
				<div className="ml-auto flex gap-1">
					<Tooltip>
						<TooltipTrigger
							render={
								<Button
									variant="ghost"
									size="icon-sm"
									aria-label={lockLabel}
									disabled={!selected}
									onClick={() => selected && dispatch({ type: "toggleLock", id: selected.id })}
								/>
							}
						>
							{selected?.isLocked ? <LockIcon /> : <LockOpenIcon />}
						</TooltipTrigger>
						<TooltipContent>{lockLabel}</TooltipContent>
					</Tooltip>
				</div>
			</div>
			<div className="flex h-14 shrink-0 items-center gap-3 px-4">
				<span className="text-sm text-muted-foreground">Paper Size:</span>
				<ToggleGroup
					value={[paper]}
					onValueChange={(v) => v[0] && onPaperChange(v[0] as PaperSize)}
					variant="outline"
				>
					<ToggleGroupItem value="a4">A4</ToggleGroupItem>
					<ToggleGroupItem value="letter">US Letter</ToggleGroupItem>
				</ToggleGroup>
				<Tooltip>
					<TooltipTrigger
						aria-label="Background image size"
						className="rounded-full text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
					>
						<InfoIcon className="size-4" />
					</TooltipTrigger>
					<TooltipContent side="right">
						Background image size:
						<br />
						Minimum - {page.width} x {page.height} pixels
					</TooltipContent>
				</Tooltip>
				<PreviewDialog
					elements={state.elements}
					customAttributes={state.customAttributes}
					dateFormat={state.dateFormat}
					page={page}
					trigger={
						<Button variant="outline" className="ml-auto">
							<EyeIcon /> Preview
						</Button>
					}
				/>
			</div>
			<div className="min-h-0 flex-1 overflow-auto bg-muted/30 p-6 pt-20 pb-20">
				{/* dynamic size: depends on paper, orientation and zoom */}
				<div
					ref={pageRef}
					aria-label="Design page"
					role="region"
					onPointerDown={(e) => {
						if (e.target === e.currentTarget) dispatch({ type: "select", id: null });
					}}
					className={cn(
						"@container relative isolate mx-auto border bg-paper shadow-sm",
						guides.isOnPageLine && "ring-2 ring-canvas-selection/60",
					)}
					style={{ width, aspectRatio: ratio }}
				>
					{state.elements.map((element) => (
						<CanvasElement
							key={element.id}
							element={element}
							pageWidth={page.width}
							pageRef={pageRef}
							isSelected={state.selectedId === element.id}
							isOutlined={
								guides.ids.includes(element.id) ||
								(selected !== undefined && isGroupedWith(element, selected))
							}
							snapping={snapping}
							isRequired={isRequiredElement(state.elements, element)}
							isGrouped={state.elements.some((other) => isGroupedWith(element, other))}
							isEditing={state.editingId === element.id}
							attributes={attributes}
							dispatch={dispatch}
						/>
					))}
					<AlignmentGuides guides={guides} pageWidth={page.width} />
				</div>
			</div>
			<div className="flex shrink-0 items-center justify-end gap-3 px-6 py-3">
				<div className="w-48">
					<Slider
						min={25}
						max={200}
						value={[zoom]}
						onValueChange={(v) => onZoomChange(Array.isArray(v) ? (v[0] ?? zoom) : v)}
					/>
				</div>
				<span className="w-10 text-right text-sm text-muted-foreground">{zoom}%</span>
			</div>
		</div>
	);
}
