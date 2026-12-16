import { type Attribute, customSample } from "@/features/design-editor/attributes";
import type { PaperSize } from "@/features/design-editor/components/editor-canvas";
import { type EditorElement, type PageSize, placeText } from "@/features/design-editor/editor-store";
import { artworkUrl, ELEMENT_CATEGORIES, elementAsUpload, PAGE_COLOR } from "@/features/design-editor/element-catalog";
import { svgDataUrl, svgDocument } from "@/features/design-editor/svg";
import { attributeText } from "@/features/design-editor/text-presets";
import { assetFileUrl } from "@/features/design-editor/api/asset-queries";
import { builtinAssetUrl } from "@/lib/assets";
import { type DateFormat, DEFAULT_DATE_FORMAT } from "@paperstamp/shared/date-format";
import {
	type DesignCustomAttribute,
	type DesignDocument,
	type DesignElement,
	type Orientation,
	RECIPIENT_NAME,
} from "@paperstamp/shared/design-document";

/** everything the editor needs to open a design, and what it saves */
export type EditorDocument = {
	paper: PaperSize;
	orientation: Orientation;
	dateFormat: DateFormat;
	elements: readonly EditorElement[];
	customAttributes: readonly Attribute[];
};

/** logical page size in px at 96 DPI, landscape */
const PAPER_PX: Record<PaperSize, PageSize> = {
	a4: { width: 1123, height: 794 },
	letter: { width: 1056, height: 816 },
};

/** the page in logical px for a paper size and orientation */
export function pagePixels(paper: PaperSize, orientation: Orientation): PageSize {
	const landscape = PAPER_PX[paper];
	return orientation === "landscape" ? landscape : { width: landscape.height, height: landscape.width };
}

/** "Start blank": an A4 landscape page with just the recipient's name, which every design needs */
export const BLANK_EDITOR_DOCUMENT: EditorDocument = {
	paper: "a4",
	orientation: "landscape",
	dateFormat: DEFAULT_DATE_FORMAT,
	elements: [
		placeText(
			{ ...attributeText(RECIPIENT_NAME), width: 640, fontSize: 48, fontFamily: "script" },
			pagePixels("a4", "landscape"),
		),
	],
	customAttributes: [],
};

/** Elements-panel artwork, drawn in code: the document stores only its id. */
const CATALOG_IMAGE_SOURCES: ReadonlyMap<string, string> = new Map(
	ELEMENT_CATEGORIES.flatMap((category) =>
		category.items.map((item): [string, string] => {
			const upload = elementAsUpload(item);
			return [upload.id, upload.url];
		}),
	),
);

/** Ids used before artwork moved to the CDN, mapped to their built-in replacement. */
const LEGACY_ASSET_IDS: ReadonlyMap<string, string> = new Map([
	["default-frame", "builtin:frame-classic-indigo-portrait"],
]);

const BUILTIN = "builtin:";

/**
 * The id a document stores for an image. Elements-panel artwork is also uploaded as
 * `builtin:element-<id>` (backend gallery seed), so saved designs reference that and the server
 * renderer can draw it; old ids map to their built-in replacement.
 */
function documentAssetId(uploadId: string): string {
	const legacy = LEGACY_ASSET_IDS.get(uploadId);
	if (legacy) return legacy;
	return CATALOG_IMAGE_SOURCES.has(uploadId) ? `${BUILTIN}${uploadId}` : uploadId;
}

/** The editor-side id for a stored asset id: catalog artwork keeps its panel id. */
function editorAssetId(assetId: string): string {
	const catalogId = assetId.startsWith(BUILTIN) ? assetId.slice(BUILTIN.length) : assetId;
	return CATALOG_IMAGE_SOURCES.has(catalogId) ? catalogId : assetId;
}

function resolveImageSource(assetId: string): string | undefined {
	// images uploaded to the workspace (`asset:<uuid>`)
	const uploaded = assetFileUrl(assetId);
	if (uploaded) return uploaded;
	const id = editorAssetId(LEGACY_ASSET_IDS.get(assetId) ?? assetId);
	// catalog artwork draws from the bundled copy (identical to the uploaded one)
	return CATALOG_IMAGE_SOURCES.get(id) ?? builtinAssetUrl(id);
}

// artwork colours are design data, not theme tokens
export const MISSING_IMAGE_SRC = svgDataUrl(
	svgDocument(
		200,
		120,
		`<rect width="200" height="120" fill="#f4f4f5" stroke="#a1a1aa" stroke-width="2" stroke-dasharray="6 4"/><text x="100" y="64" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#71717a">Image unavailable</text>`,
	),
);

function toDocumentElement(element: EditorElement): DesignElement {
	const base = {
		id: element.id,
		x: element.x,
		y: element.y,
		width: element.width,
		rotation: element.rotation,
		isLocked: element.isLocked ?? false,
		groupId: element.groupId,
	};
	switch (element.kind) {
		case "image":
			return {
				...base,
				kind: "image",
				assetId: documentAssetId(element.uploadId),
				name: element.name,
				height: element.height,
				colors: element.colors,
				fit: element.fit,
			};
		case "text":
			return {
				...base,
				kind: "text",
				text: element.text,
				fontSize: element.fontSize,
				fontWeight: element.fontWeight,
				fontFamily: element.fontFamily,
				isUppercase: element.isUppercase,
				isItalic: element.isItalic,
				isUnderlined: element.isUnderlined,
				letterSpacing: element.letterSpacing,
				lineHeight: element.lineHeight,
				textAlign: element.textAlign,
				color: element.color,
			};
		case "qr":
			return { ...base, kind: "qr", source: element.source, value: element.value, color: element.color };
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

function fromDocumentElement(element: DesignElement): EditorElement {
	switch (element.kind) {
		case "image": {
			const { assetId, ...rest } = element;
			return {
				...rest,
				uploadId: editorAssetId(assetId),
				src:
					(element.colors && artworkUrl(editorAssetId(assetId), element.colors)) ??
					(assetId === PAGE_COLOR.id ? PAGE_COLOR.url : undefined) ?? resolveImageSource(assetId) ?? MISSING_IMAGE_SRC,
			};
		}
		case "text":
		case "qr":
			return element;
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

function toDocumentAttribute(attribute: Attribute): DesignCustomAttribute {
	return {
		placeholder: attribute.placeholder,
		label: attribute.label,
		group: "custom",
		type: attribute.type,
		scope: attribute.scope,
		dateFormat: null,
		isCustom: true,
	};
}

function fromDocumentAttribute(attribute: DesignCustomAttribute): Attribute {
	return {
		placeholder: attribute.placeholder,
		label: attribute.label,
		group: "Custom",
		type: attribute.type,
		scope: attribute.scope,
		sample: () => customSample(attribute.type, attribute.label),
	};
}

export function toDesignDocument(editor: EditorDocument): DesignDocument {
	return {
		schemaVersion: 1,
		page: { size: editor.paper, orientation: editor.orientation },
		dateFormat: editor.dateFormat,
		customAttributes: editor.customAttributes.map(toDocumentAttribute),
		elements: editor.elements.map(toDocumentElement),
	};
}

export function fromDesignDocument(document: DesignDocument): EditorDocument {
	return {
		paper: document.page.size,
		orientation: document.page.orientation,
		dateFormat: document.dateFormat,
		elements: document.elements.map(fromDocumentElement),
		customAttributes: document.customAttributes.map(fromDocumentAttribute),
	};
}
