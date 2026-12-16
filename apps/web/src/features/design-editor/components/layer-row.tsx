import { GripVerticalIcon, LockIcon, LockOpenIcon } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import type { KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { QrCodeImage } from "@/features/design-editor/components/qr-code-image";
import { type EditorAction, type EditorElement, elementName } from "@/features/design-editor/editor-store";
import { textClassName } from "@/features/design-editor/element-style";
import { fontFamilyCss } from "@/features/design-editor/fonts";
import { cn } from "@/lib/utils";

/** largest font size a text thumbnail uses, in px */
const MAX_PREVIEW_FONT = 22;

type LayerRowProps = {
	element: EditorElement;
	isSelected: boolean;
	dispatch: (action: EditorAction) => void;
};

export function LayerRow({ element, isSelected, dispatch }: LayerRowProps) {
	const controls = useDragControls();
	const name = elementName(element);
	const isLocked = element.isLocked === true;

	// the list is top layer first, so "up" brings the element forward
	function handleGripKeyDown(e: KeyboardEvent<HTMLButtonElement>) {
		const direction = e.key === "ArrowUp" ? "forward" : e.key === "ArrowDown" ? "backward" : null;
		if (!direction) return;
		e.preventDefault();
		dispatch({ type: "reorder", id: element.id, direction });
	}

	return (
		<Reorder.Item
			value={element}
			dragListener={false}
			dragControls={controls}
			// subtle lift while dragging; layout animation handles the rest
			whileDrag={{ scale: 1.02 }}
			transition={{ type: "spring", bounce: 0.15, duration: 0.25 }}
			className={cn(
				"group relative flex h-16 items-center gap-1 rounded-xl border bg-background pr-1 transition-colors",
				isSelected ? "border-primary ring-1 ring-primary" : "hover:border-primary/40",
			)}
		>
			<button
				type="button"
				aria-label={`Reorder ${name}. Use arrow keys to move up or down.`}
				onPointerDown={(e) => controls.start(e)}
				onKeyDown={handleGripKeyDown}
				className="flex h-full w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-l-xl text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
			>
				<GripVerticalIcon className="size-4" />
			</button>
			<button
				type="button"
				aria-label={`Select ${name}`}
				aria-pressed={isSelected}
				onClick={() => dispatch({ type: "select", id: element.id })}
				className="flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden rounded-md bg-paper px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				{element.kind === "image" ? (
					<img src={element.src} alt="" className="max-h-12 max-w-full object-contain" />
				) : element.kind === "qr" ? (
					<QrCodeImage element={element} className="size-12" />
				) : (
					<span
						className={cn(textClassName(element), "truncate whitespace-nowrap")}
						// dynamic: the layer's own typography, capped to fit the row
						style={{
							fontFamily: fontFamilyCss(element.fontFamily),
							fontSize: Math.min(element.fontSize, MAX_PREVIEW_FONT),
							fontWeight: element.fontWeight,
							color: element.color,
						}}
					>
						{name}
					</span>
				)}
			</button>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label={isLocked ? `Unlock ${name}` : `Lock ${name}`}
				aria-pressed={isLocked}
				onClick={() => dispatch({ type: "toggleLock", id: element.id })}
				className={cn(
					"shrink-0 text-muted-foreground",
					!isLocked && "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
				)}
			>
				{isLocked ? <LockIcon /> : <LockOpenIcon />}
			</Button>
		</Reorder.Item>
	);
}
