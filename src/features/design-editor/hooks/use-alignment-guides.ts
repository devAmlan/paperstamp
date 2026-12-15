import { type RefObject, useState } from "react";
import { type Box, type Guides, NO_GUIDES, snapCorner, snapMove } from "@/features/design-editor/alignment";
import {
	type EditorElement,
	elementHeight,
	isGroupedWith,
	type PageSize,
} from "@/features/design-editor/editor-store";

/** how close a dragged element gets to a guide before it snaps, in screen px */
const SNAP_REACH = 5;

type Point = { x: number; y: number };

export type ElementSnapping = {
	/** where moving the element to this position ends up */
	move: (element: EditorElement, to: Point) => Point;
	/** how far to shift the corner being resized; at most one direction */
	resize: (element: EditorElement, corner: Point) => Point;
	end: () => void;
};

/** Lines up the element being dragged with the page and the other elements, and says where. */
export function useAlignmentGuides(
	elements: readonly EditorElement[],
	page: PageSize,
	pageRef: RefObject<HTMLDivElement | null>,
): { guides: Guides; snapping: ElementSnapping } {
	const [guides, setGuides] = useState(NO_GUIDES);

	const scale = () => (pageRef.current?.clientWidth ?? page.width) / page.width;

	function boxOf(element: EditorElement): Box {
		// text has no stored height
		const node = pageRef.current?.querySelector(`[data-element-id="${CSS.escape(element.id)}"]`);
		const height = elementHeight(element) ?? (node?.clientHeight ?? 0) / scale();
		const { id, x, y, width, rotation } = element;
		return { id, x, y, width, height, rotation };
	}

	/** its group moves along, so there's nothing to line up with there */
	function othersOf(element: EditorElement): Box[] {
		return elements.filter((e) => e.id !== element.id && !isGroupedWith(e, element)).map(boxOf);
	}

	return {
		guides,
		snapping: {
			move: (element, to) => {
				const snapped = snapMove({ ...boxOf(element), ...to }, othersOf(element), page, SNAP_REACH / scale());
				setGuides(snapped.guides);
				return { x: snapped.x, y: snapped.y };
			},
			resize: (element, corner) => {
				// a resize leaves the rest of the group where it is
				const others = elements.filter((e) => e.id !== element.id).map(boxOf);
				const snapped = snapCorner(corner, others, page, SNAP_REACH / scale());
				setGuides(snapped.guides);
				return { x: snapped.dx, y: snapped.dy };
			},
			end: () => setGuides(NO_GUIDES),
		},
	};
}
