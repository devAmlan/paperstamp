import type { Upload } from "@/features/design-editor/editor-store";
import { recolorableAssetUrl } from "@/lib/assets";
import { recolorSvg, svgDataUrl, svgDocument, svgStar } from "@/features/design-editor/svg";

/** artwork colours are design data, not theme tokens */
const INK = "#242424";
const GOLD = "#f5b301";
const BLUE = "#1d6ce0";
const NAVY = "#0b1f5c";
const CREAM = "#fff7e0";
const ICE = "#e8efff";

export type ElementAsset = { id: string; label: string; width: number; height: number; svg: string };
export type ElementCategory = { id: string; label: string; items: readonly ElementAsset[] };

function asset(id: string, label: string, width: number, height: number, body: string): ElementAsset {
	return { id, label, width, height, svg: svgDocument(width, height, body) };
}

function starRow(count: number, color: string): string {
	return Array.from({ length: count }, (_, i) => svgStar(20 + i * 40, 20, 16, color)).join("");
}

function starArc(color: string): string {
	const sizes = [8, 11, 15, 11, 8];
	return sizes
		.map((r, i) => svgStar(20 + i * 40, 46 - Math.sin((Math.PI * i) / 4) * 26, r, color))
		.join("");
}

function ribbon(color: string): string {
	const tail = `fill="${color}" fill-opacity="0.75"`;
	return [
		`<polygon points="0,38 22,30 22,62 0,58 10,48" ${tail}/>`,
		`<polygon points="240,38 218,30 218,62 240,58 230,48" ${tail}/>`,
		`<path d="M18 30 Q120 -2 222 30 L222 56 Q120 24 18 56 Z" fill="${color}"/>`,
	].join("");
}

function shield(stroke: string, fill: string): string {
	return `<polygon points="60,6 112,32 112,98 60,134 8,98 8,32" fill="${fill}" stroke="${stroke}" stroke-width="8" stroke-linejoin="round"/>`;
}

export const ELEMENT_CATEGORIES: readonly ElementCategory[] = [
	{
		id: "shapes",
		label: "Shapes",
		items: [
			asset("vertical-line", "Vertical line", 8, 200, `<rect x="3" width="2" height="200" fill="${INK}"/>`),
			asset("horizontal-line", "Horizontal line", 300, 8, `<rect y="3" width="300" height="2" fill="${INK}"/>`),
			asset("square", "Square", 160, 160, `<rect x="2" y="2" width="156" height="156" fill="none" stroke="${INK}" stroke-width="4"/>`),
			asset("circle", "Circle", 160, 160, `<circle cx="80" cy="80" r="77" fill="none" stroke="${INK}" stroke-width="4"/>`),
			asset("rounded-rectangle", "Rounded rectangle", 240, 140, `<rect x="2" y="2" width="236" height="136" rx="20" fill="none" stroke="${INK}" stroke-width="4"/>`),
		],
	},
	{
		id: "graphics",
		label: "Graphics",
		items: [
			asset("star-arc", "Arc of stars", 200, 64, starArc(GOLD)),
			asset("star-row", "Row of five stars", 200, 40, starRow(5, GOLD)),
			asset("three-stars", "Three stars", 120, 40, starRow(3, GOLD)),
			asset("single-star", "Star", 80, 80, svgStar(40, 42, 38, GOLD)),
		],
	},
	{
		id: "ribbons",
		label: "Ribbons",
		items: [
			asset("ribbon-blue", "Blue ribbon", 240, 64, ribbon(BLUE)),
			asset("ribbon-navy", "Navy ribbon", 240, 64, ribbon(NAVY)),
			asset("ribbon-gold", "Gold ribbon", 240, 64, ribbon(GOLD)),
		],
	},
	{
		id: "bases",
		label: "Bases",
		items: [
			asset("shield-gold", "Gold shield", 120, 140, shield(GOLD, CREAM)),
			asset("shield-navy", "Navy shield", 120, 140, shield(NAVY, ICE)),
			asset("seal-gold", "Gold seal", 140, 140, `<circle cx="70" cy="70" r="64" fill="${CREAM}" stroke="${GOLD}" stroke-width="8"/><circle cx="70" cy="70" r="50" fill="none" stroke="${GOLD}" stroke-width="2"/>`),
		],
	},
];

export function elementUrl(item: ElementAsset): string {
	return svgDataUrl(item.svg);
}

/** shape the asset like an upload so it can be placed with the same action */
export function elementAsUpload(item: ElementAsset): Upload {
	return { id: `element-${item.id}`, name: item.label, url: elementUrl(item), width: item.width, height: item.height };
}

const PAGE_COLOR_SVG = svgDocument(100, 100, `<rect width="100" height="100" fill="#ffffff"/>`);

/** a plain background; its one colour is what gets changed. The server renderer has the same. */
export const PAGE_COLOR: Upload = {
	id: "page-color",
	name: "Background color",
	url: svgDataUrl(PAGE_COLOR_SVG),
	width: 100,
	height: 100,
};

/** markup of artwork whose colours can be changed, by the id it's placed with */
const ARTWORK = new Map<string, string>([
	[PAGE_COLOR.id, PAGE_COLOR_SVG],
	...ELEMENT_CATEGORIES.flatMap((category) =>
		category.items.map((item): [string, string] => [elementAsUpload(item).id, item.svg]),
	),
]);

/** Adds template artwork, which is loaded when needed. */
export function rememberArtwork(uploadId: string, svg: string): void {
	ARTWORK.set(uploadId, svg);
}

/** the colours in a piece of artwork (lower-case `#rrggbb`); none for uploads */
export function artworkColors(uploadId: string): string[] {
	const svg = ARTWORK.get(uploadId) ?? "";
	return [...new Set(Array.from(svg.matchAll(/#[0-9a-f]{6}\b/gi), ([color]) => color.toLowerCase()))];
}

/** whether it's artwork with colours to change, rather than an uploaded image */
export function isRecolorable(uploadId: string): boolean {
	return ARTWORK.has(uploadId) || recolorableAssetUrl(uploadId) !== undefined;
}

/** artwork drawn with some of its colours replaced; `undefined` for uploads */
export function artworkUrl(uploadId: string, colors: Readonly<Record<string, string>> = {}): string | undefined {
	const svg = ARTWORK.get(uploadId);
	return svg === undefined ? recolorableAssetUrl(uploadId, colors) : svgDataUrl(recolorSvg(svg, colors));
}
