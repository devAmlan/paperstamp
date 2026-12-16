import { renderSVG } from "uqr";
import { googleFontCss, googleFontOf } from "@/libs/fonts";
import type { DateSettings } from "@/libs/issuance/placeholders";
import { getTextObject } from "@/libs/s3";
import { FONT_STACKS, fontFaceCss, GOOGLE_FONTS_URL } from "./fonts";

/** Logical page px at 96 DPI, landscape; same as the editor's `PAPER_PX`. */
const PAPER_PX = {
	a4: { width: 1123, height: 794 },
	letter: { width: 1056, height: 816 },
} as const;
const LINE_HEIGHT = 1.25;
const BUILTIN = "builtin:";
/** Ids saved before artwork moved to S3, mapped like the frontend's `LEGACY_ASSET_IDS`. */
const LEGACY_ASSET_IDS: Readonly<Record<string, string>> = {
	"default-frame": "builtin:frame-classic-indigo-portrait",
};
/** A plain background in the picked color; same as the editor's `PAGE_COLOR`. */
const PAGE_COLOR_ID = "page-color";
const PAGE_COLOR_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect width="100" height="100" fill="#ffffff"/></svg>`;
const ASSET_CACHE_MS = 10 * 60 * 1000;
const MISSING_IMAGE = svgDataUrl(
	`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="120" viewBox="0 0 200 120"><rect width="200" height="120" fill="#f4f4f5" stroke="#a1a1aa" stroke-width="2" stroke-dasharray="6 4"/><text x="100" y="64" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#71717a">Image unavailable</text></svg>`,
);

type ElementBase = { id: string; x: number; y: number; width: number; rotation: number };
export type RenderableElement =
	| (ElementBase & {
			kind: "image";
			assetId: string;
			name: string;
			height: number;
			colors?: Record<string, string>;
			fit?: "cover";
	  })
	| (ElementBase & {
			kind: "text";
			text: string;
			fontSize: number;
			fontWeight: number;
			/** a key of `FONT_STACKS`, or `google:<id>` */
			fontFamily: string;
			isUppercase: boolean;
			isItalic: boolean;
			isUnderlined?: boolean;
			letterSpacing: number;
			lineHeight?: number;
			textAlign?: "left" | "center" | "right";
			color: string;
	  })
	| (ElementBase & { kind: "qr"; value: string; color: string });

export type RenderableDocument = DateSettings & {
	page: { size: keyof typeof PAPER_PX; orientation: "landscape" | "portrait" };
	elements: RenderableElement[];
};

export type PageSize = { width: number; height: number };

function svgDataUrl(svg: string): string {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function escapeHtml(value: string): string {
	return value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);
}

/** Only `#rgb`, `#rrggbb` or `#rrggbbaa` reaches CSS, as the API validates. */
function safeColor(value: string): string {
	return /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(value) ? value : "#000000";
}

function fontStack(fontFamily: string): string {
	const google = googleFontOf(fontFamily);
	if (google) return `'google:${google.id}', sans-serif`;
	return FONT_STACKS[fontFamily as keyof typeof FONT_STACKS] ?? FONT_STACKS.sans;
}

/** Rules for the Google fonts in use; `renderPng`/`renderPdf` serve the files they refer to. */
async function googleFontsCss(elements: readonly RenderableElement[]): Promise<string> {
	const ids = new Set(
		elements.flatMap((e) => (e.kind === "text" ? (googleFontOf(e.fontFamily)?.id ?? []) : [])),
	);
	const css = await Promise.all(
		[...ids].map((id) => googleFontCss(id, `${GOOGLE_FONTS_URL}${id}/`)),
	);
	return css.join("");
}

export function pageSize(page: RenderableDocument["page"]): PageSize {
	const landscape = PAPER_PX[page.size];
	return page.orientation === "landscape"
		? landscape
		: { width: landscape.height, height: landscape.width };
}

/** Replaces every known placeholder; unknown ones stay visible, as in the editor preview. */
function fill(text: string, values: Readonly<Record<string, string>>): string {
	return text.replace(/\[[a-z_]+\.[a-z0-9_]+\]/g, (match) => values[match] ?? match);
}

/** Same as the editor's `recolorSvg`. */
export function recolorSvg(svg: string, colors: Readonly<Record<string, string>>): string {
	return svg.replace(/#[0-9a-f]{6}\b/gi, (color) => {
		const picked = colors[color.toLowerCase()];
		return picked ? safeColor(picked) : color;
	});
}

/** artwork markup; `null`: not in the bucket */
const assetCache = new Map<string, { svg: string | null; expires: number }>();

/** Inlines an uploaded image (`asset:<uuid>`) as a data URL; `null` when it can't be drawn. */
export type AssetResolver = (assetId: string) => Promise<string | null>;

const ASSET_PREFIX = "asset:";

/**
 * Built-in artwork from the assets bucket and the workspace's uploads (through `resolveAsset`),
 * inlined; anything else is the "Image unavailable" box.
 */
async function imageSrc(
	{ assetId, colors = {} }: { assetId: string; colors?: Record<string, string> },
	resolveAsset: AssetResolver | undefined,
): Promise<string> {
	if (assetId.startsWith(ASSET_PREFIX)) {
		return (await resolveAsset?.(assetId)) ?? MISSING_IMAGE;
	}
	if (assetId === PAGE_COLOR_ID) return svgDataUrl(recolorSvg(PAGE_COLOR_SVG, colors));
	const id =
		LEGACY_ASSET_IDS[assetId] ??
		(assetId.startsWith("element-") ? `${BUILTIN}${assetId}` : assetId);
	if (!id.startsWith(BUILTIN)) return MISSING_IMAGE;
	const name = id.slice(BUILTIN.length);
	if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) return MISSING_IMAGE;
	let artwork = assetCache.get(name);
	if (!artwork || artwork.expires <= Date.now()) {
		const object = await getTextObject(`builtin/${name}.svg`);
		const svg = object?.contentType === "image/svg+xml" ? object.body : null;
		artwork = { svg, expires: Date.now() + ASSET_CACHE_MS };
		assetCache.set(name, artwork);
	}
	return artwork.svg === null ? MISSING_IMAGE : svgDataUrl(recolorSvg(artwork.svg, colors));
}

async function elementHtml(
	element: RenderableElement,
	values: Readonly<Record<string, string>>,
	resolveAsset: AssetResolver | undefined,
): Promise<string> {
	const box = `left:${element.x}px;top:${element.y}px;width:${element.width}px;transform:rotate(${element.rotation}deg)`;
	switch (element.kind) {
		case "image":
			return `<div class="el" style="${box};height:${element.height}px"><img${element.fit === "cover" ? ' style="object-fit:cover"' : ""} alt="${escapeHtml(element.name)}" src="${await imageSrc(element, resolveAsset)}"></div>`;
		case "qr": {
			const value = fill(element.value, values);
			const svg = renderSVG(value || " ", {
				border: 0,
				blackColor: safeColor(element.color),
				whiteColor: "transparent",
			});
			return `<div class="el" style="${box};height:${element.width}px"><img alt="" src="${svgDataUrl(svg)}"></div>`;
		}
		case "text": {
			const style = [
				`font-family:${fontStack(element.fontFamily)}`,
				`font-size:${element.fontSize}px`,
				`font-weight:${Math.round(element.fontWeight)}`,
				`letter-spacing:${element.letterSpacing}px`,
				`color:${safeColor(element.color)}`,
				element.isUppercase ? "text-transform:uppercase" : "",
				element.isItalic ? "font-style:italic" : "",
				element.isUnderlined ? "text-decoration:underline" : "",
				element.lineHeight ? `line-height:${element.lineHeight}` : "",
				element.textAlign ? `text-align:${element.textAlign}` : "",
			]
				.filter(Boolean)
				.join(";");
			return `<div class="el" style="${box}"><span class="text" style="${style}">${escapeHtml(fill(element.text, values))}</span></div>`;
		}
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

/**
 * A standalone HTML page drawing the design with `values` filled in: the same geometry and text
 * styles as the frontend's `DesignPageView`, at the page's logical size in px.
 */
export async function renderDesignHtml(
	document: RenderableDocument,
	values: Readonly<Record<string, string>>,
	options: { resolveAsset?: AssetResolver } = {},
): Promise<{ html: string; page: PageSize }> {
	const page = pageSize(document.page);
	const body = (
		await Promise.all(
			document.elements.map((element) => elementHtml(element, values, options.resolveAsset)),
		)
	).join("");
	const html = `<!doctype html><html><head><meta charset="utf-8"><style>
${fontFaceCss()}${await googleFontsCss(document.elements)}
@page{size:${page.width}px ${page.height}px;margin:0}
html,body{margin:0;padding:0;background:#fff}
.page{position:relative;overflow:hidden;width:${page.width}px;height:${page.height}px;background:#fff}
.el{position:absolute}
.el img{display:block;width:100%;height:100%;object-fit:fill}
.text{display:block;width:100%;text-align:center;overflow-wrap:break-word;word-break:break-word;white-space:pre-wrap;line-height:${LINE_HEIGHT}}
</style></head><body><div class="page">${body}</div></body></html>`;
	return { html, page };
}
