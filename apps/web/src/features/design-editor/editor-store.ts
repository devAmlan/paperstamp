import type { Attribute } from "@/features/design-editor/attributes";
import type { PaperSize } from "@/features/design-editor/components/editor-canvas";
import { artworkUrl, isRecolorable, PAGE_COLOR } from "@/features/design-editor/element-catalog";
import type { DateFormat } from "@paperstamp/shared/date-format";
import { hasRecipientName, type Orientation } from "@paperstamp/shared/design-document";

/** an image to place: an upload (`asset:<uuid>`, served by the API) or built-in artwork */
export type Upload = {
	id: string;
	name: string;
	url: string;
	width: number;
	height: number;
	/** who uploaded it (only they can delete it); none for built-in artwork */
	uploadedById?: string | null;
};

export type PageSize = { width: number; height: number };

export type FontFamily = "sans" | "serif" | "script" | `google:${string}`;
export type TextAlign = "left" | "center" | "right";

/** shared geometry in logical page px (96 DPI), independent of zoom */
type ElementBase = {
	id: string;
	x: number;
	y: number;
	width: number;
	rotation: number;
	/** locked elements can't be moved, edited or picked on the canvas (e.g. a full-page background) */
	isLocked?: boolean;
	/** elements with the same one move together */
	groupId?: string;
};

export type ImageElement = ElementBase & {
	kind: "image";
	uploadId: string;
	name: string;
	src: string;
	height: number;
	/** Elements-panel artwork: original colour → the one picked instead */
	colors?: Readonly<Record<string, string>>;
	/** fill the box, cropping what sticks out (backgrounds); otherwise stretched to it */
	fit?: "cover";
};

/** height follows the text, so only width is stored */
export type TextElement = ElementBase & {
	kind: "text";
	text: string;
	fontSize: number;
	fontWeight: number;
	fontFamily: FontFamily;
	isUppercase: boolean;
	isItalic: boolean;
	isUnderlined?: boolean;
	letterSpacing: number;
	/** `LINE_HEIGHT` unless set */
	lineHeight?: number;
	/** centred unless set */
	textAlign?: TextAlign;
	/** user-picked colour, part of the design (not themed) */
	color: string;
};

/** square: height equals width. `value` may contain placeholders, resolved at issue time */
export type QrElement = ElementBase & {
	kind: "qr";
	source: QrSource;
	value: string;
	/** user-picked colour of the dark modules */
	color: string;
};

export type QrSource = "verification" | "custom";

export type EditorElement = ImageElement | TextElement | QrElement;

/** a text element before it is placed: offsets are from the page centre */
export type TextSpec = Omit<TextElement, "id" | "kind" | "x" | "y" | "rotation"> & {
	offsetX?: number;
	offsetY: number;
};

export type EditorState = {
	paper: PaperSize;
	orientation: Orientation;
	/** how every date on the certificate is printed */
	dateFormat: DateFormat;
	/** attributes the user defined for this design */
	customAttributes: Attribute[];
	/** paint order: last is on top */
	elements: EditorElement[];
	selectedId: string | null;
	/** text element whose content is being typed into */
	editingId: string | null;
};

export type ElementPatch = Partial<
	Pick<ImageElement, "x" | "y" | "width" | "height" | "rotation" | "colors"> &
		Omit<TextElement, keyof ElementBase | "kind">
>;

export type EditorAction =
	| { type: "addAttribute"; attribute: Attribute }
	| { type: "addImage"; upload: Upload; page: PageSize }
	| { type: "addText"; specs: readonly TextSpec[]; page: PageSize }
	| { type: "addQr"; source: QrSource; value: string; page: PageSize }
	| { type: "select"; id: string | null }
	| { type: "edit"; id: string | null }
	| { type: "update"; id: string; patch: ElementPatch }
	| { type: "remove"; id: string }
	| { type: "duplicate"; id: string }
	/** put the element in the selected element's group, or take it out */
	| { type: "toggleGrouped"; id: string }
	| { type: "ungroup"; id: string }
	| { type: "reorder"; id: string; direction: "forward" | "backward" }
	| { type: "setOrder"; ids: readonly string[] }
	| { type: "toggleLock"; id: string }
	| { type: "setPaper"; paper: PaperSize; from: PageSize; to: PageSize }
	| { type: "setDateFormat"; dateFormat: DateFormat }
	/** cover the page with an image, locked at the bottom; replaces the current background */
	| { type: "setBackground"; upload: Upload; page: PageSize }
	/** replace a colour of the background; an uploaded image or none becomes a plain colour */
	| { type: "setBackgroundColor"; original: string; color: string; page: PageSize }
	/** swap in another design's content (e.g. a gallery template) */
	| {
			type: "replaceDocument";
			paper: PaperSize;
			orientation: Orientation;
			elements: readonly EditorElement[];
			customAttributes: readonly Attribute[];
	  };


export const LINE_HEIGHT = 1.25;
const QR_SIZE = 140;
const QR_COLOR = "#242424";

/** short human name for lists and screen readers */
export function elementName(element: EditorElement): string {
	switch (element.kind) {
		case "image":
			return element.name;
		case "text":
			return element.text.replace(/\s+/g, " ");
		case "qr":
			return element.source === "verification" ? "Verification QR code" : `QR code: ${element.value}`;
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

/** rendered height in page px; text has none stored because it follows its content */
export function elementHeight(element: EditorElement): number | undefined {
	switch (element.kind) {
		case "image":
			return element.height;
		case "qr":
			return element.width;
		case "text":
			return undefined;
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}
const DUPLICATE_OFFSET = 16;
/** a newly placed image fills at most this share of the page */
const INITIAL_FIT = 0.4;

function placeImage(upload: Upload, page: PageSize): ImageElement {
	const scale = Math.min(
		1,
		(page.width * INITIAL_FIT) / upload.width,
		(page.height * INITIAL_FIT) / upload.height,
	);
	const width = upload.width * scale;
	const height = upload.height * scale;
	return {
		id: crypto.randomUUID(),
		kind: "image",
		uploadId: upload.id,
		name: upload.name,
		src: upload.url,
		x: (page.width - width) / 2,
		y: (page.height - height) / 2,
		width,
		height,
		rotation: 0,
	};
}

/** the background: a locked image covering the whole page, at the bottom of the layers */
export function backgroundOf(elements: readonly EditorElement[], page: PageSize): ImageElement | undefined {
	const bottom = elements[0];
	return bottom?.kind === "image" &&
		bottom.isLocked &&
		bottom.x === 0 &&
		bottom.y === 0 &&
		bottom.width === page.width &&
		bottom.height === page.height
		? bottom
		: undefined;
}

/** keeps a cropped background covering the page when the page size changes */
function resizeBackground(elements: EditorElement[], from: PageSize, to: PageSize): EditorElement[] {
	const background = backgroundOf(elements, from);
	if (background?.fit !== "cover") return elements;
	return [{ ...background, width: to.width, height: to.height }, ...elements.slice(1)];
}

function placeBackground(upload: Upload, page: PageSize): ImageElement {
	return {
		id: crypto.randomUUID(),
		kind: "image",
		uploadId: upload.id,
		name: upload.name,
		src: upload.url,
		x: 0,
		y: 0,
		width: page.width,
		height: page.height,
		rotation: 0,
		isLocked: true,
		fit: "cover",
	};
}

export function placeText({ offsetX = 0, offsetY, ...spec }: TextSpec, page: PageSize): TextElement {
	const lineHeight = spec.fontSize * LINE_HEIGHT;
	return {
		...spec,
		id: crypto.randomUUID(),
		kind: "text",
		x: (page.width - spec.width) / 2 + offsetX,
		y: page.height / 2 + offsetY - lineHeight / 2,
		rotation: 0,
	};
}

function placeQr(source: QrSource, value: string, page: PageSize): QrElement {
	return {
		id: crypto.randomUUID(),
		kind: "qr",
		source,
		value,
		color: QR_COLOR,
		x: (page.width - QR_SIZE) / 2,
		y: (page.height - QR_SIZE) / 2,
		width: QR_SIZE,
		rotation: 0,
	};
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
	if (to < 0 || to >= list.length) return [...list];
	const next = [...list];
	const [item] = next.splice(from, 1);
	if (item !== undefined) next.splice(to, 0, item);
	return next;
}

/** the only element showing the recipient's name, which every design needs: it can't be deleted */
export function isRequiredElement(elements: readonly EditorElement[], element: EditorElement): boolean {
	return hasRecipientName([element]) && !hasRecipientName(elements.filter((e) => e.id !== element.id));
}

/** whether two different elements move together */
export function isGroupedWith(a: EditorElement, b: EditorElement): boolean {
	return a.id !== b.id && a.groupId !== undefined && a.groupId === b.groupId;
}

function patchElement(element: EditorElement, patch: ElementPatch): EditorElement {
	const { x, y, width, rotation, height, colors, ...text } = patch;
	const geometry = {
		x: x ?? element.x,
		y: y ?? element.y,
		width: width ?? element.width,
		rotation: rotation ?? element.rotation,
	};
	switch (element.kind) {
		case "image":
			return {
				...element,
				...geometry,
				height: height ?? element.height,
				...(colors && { colors, src: artworkUrl(element.uploadId, colors) ?? element.src }),
			};
		case "text":
			return { ...element, ...geometry, ...text };
		case "qr":
			return { ...element, ...geometry };
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
	switch (action.type) {
		case "addAttribute":
			return state.customAttributes.some((a) => a.placeholder === action.attribute.placeholder)
				? state
				: { ...state, customAttributes: [...state.customAttributes, action.attribute] };
		case "addImage": {
			const element = placeImage(action.upload, action.page);
			return { ...state, elements: [...state.elements, element], selectedId: element.id, editingId: null };
		}
		case "addText": {
			// a combination moves as one
			const groupId = action.specs.length > 1 ? crypto.randomUUID() : undefined;
			const added = action.specs.map((spec) => ({ ...placeText(spec, action.page), groupId }));
			return {
				...state,
				elements: [...state.elements, ...added],
				selectedId: added.at(-1)?.id ?? state.selectedId,
				editingId: null,
			};
		}
		case "addQr": {
			const element = placeQr(action.source, action.value, action.page);
			return { ...state, elements: [...state.elements, element], selectedId: element.id, editingId: null };
		}
		case "select":
			return {
				...state,
				selectedId: action.id,
				editingId: state.editingId === action.id ? state.editingId : null,
			};
		case "edit":
			return { ...state, editingId: action.id, selectedId: action.id ?? state.selectedId };
		case "update": {
			const target = state.elements.find((e) => e.id === action.id);
			if (!target) return state;
			const { x = target.x, y = target.y, width } = action.patch;
			// a move takes the group along; a resize, which can also set the position, doesn't
			const isMove = width === undefined && (x !== target.x || y !== target.y);
			return {
				...state,
				elements: state.elements.map((e) => {
					if (e.id === target.id) return patchElement(e, action.patch);
					return isMove && !e.isLocked && isGroupedWith(e, target)
						? { ...e, x: e.x + x - target.x, y: e.y + y - target.y }
						: e;
				}),
			};
		}
		case "toggleGrouped": {
			const selected = state.elements.find((e) => e.id === state.selectedId);
			const target = state.elements.find((e) => e.id === action.id);
			if (!target || target === selected) return state;
			if (!selected) return { ...state, selectedId: target.id, editingId: null };
			if (isGroupedWith(target, selected)) {
				return {
					...state,
					elements: state.elements.map((e) => (e === target ? { ...e, groupId: undefined } : e)),
				};
			}
			const groupId = selected.groupId ?? crypto.randomUUID();
			return {
				...state,
				// the target's own group comes along
				elements: state.elements.map((e) =>
					e === selected || e === target || isGroupedWith(e, target) ? { ...e, groupId } : e,
				),
			};
		}
		case "ungroup": {
			const target = state.elements.find((e) => e.id === action.id);
			if (!target) return state;
			return {
				...state,
				elements: state.elements.map((e) =>
					e === target || isGroupedWith(e, target) ? { ...e, groupId: undefined } : e,
				),
			};
		}
		case "remove": {
			const target = state.elements.find((e) => e.id === action.id);
			if (!target || isRequiredElement(state.elements, target)) return state;
			return {
				...state,
				elements: state.elements.filter((e) => e.id !== action.id),
				selectedId: state.selectedId === action.id ? null : state.selectedId,
				editingId: state.editingId === action.id ? null : state.editingId,
			};
		}
		case "duplicate": {
			const source = state.elements.find((e) => e.id === action.id);
			if (!source) return state;
			const copy = {
				...source,
				id: crypto.randomUUID(),
				groupId: undefined,
				x: source.x + DUPLICATE_OFFSET,
				y: source.y + DUPLICATE_OFFSET,
			};
			return { ...state, elements: [...state.elements, copy], selectedId: copy.id, editingId: null };
		}
		case "reorder": {
			const index = state.elements.findIndex((e) => e.id === action.id);
			if (index === -1) return state;
			const to = action.direction === "forward" ? index + 1 : index - 1;
			if (to < 0 || to >= state.elements.length) return state;
			return { ...state, elements: move(state.elements, index, to) };
		}
		case "setOrder": {
			const byId = new Map(state.elements.map((e) => [e.id, e]));
			const ordered = action.ids.flatMap((id) => {
				const element = byId.get(id);
				return element ? [element] : [];
			});
			return ordered.length === state.elements.length ? { ...state, elements: ordered } : state;
		}
		case "toggleLock":
			return {
				...state,
				elements: state.elements.map((e) => (e.id === action.id ? { ...e, isLocked: !e.isLocked } : e)),
				editingId: state.editingId === action.id ? null : state.editingId,
			};
		case "setPaper":
			return {
				...state,
				paper: action.paper,
				elements: resizeBackground(state.elements, action.from, action.to),
			};
		case "setDateFormat":
			return { ...state, dateFormat: action.dateFormat };
		case "setBackground": {
			const element = placeBackground(action.upload, action.page);
			const rest = backgroundOf(state.elements, action.page) ? state.elements.slice(1) : state.elements;
			return { ...state, elements: [element, ...rest], selectedId: null, editingId: null };
		}
		case "setBackgroundColor": {
			const current = backgroundOf(state.elements, action.page);
			const background =
				current && isRecolorable(current.uploadId) ? current : placeBackground(PAGE_COLOR, action.page);
			const colors = { ...background.colors, [action.original]: action.color };
			return {
				...state,
				elements: [patchElement(background, { colors }), ...state.elements.slice(current ? 1 : 0)],
			};
		}
		case "replaceDocument":
			return {
				...state,
				paper: action.paper,
				orientation: action.orientation,
				elements: [...action.elements],
				customAttributes: [...action.customAttributes],
				selectedId: null,
				editingId: null,
			};
		default: {
			const unreachable: never = action;
			return unreachable;
		}
	}
}
