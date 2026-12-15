import type { FontFamily } from "@/features/design-editor/editor-store";
import { apiUrl } from "@/lib/api-client";

const GOOGLE_PREFIX = "google:";

type GoogleFontFamily = Extract<FontFamily, `google:${string}`>;

export type FontOption = { value: FontFamily; name: string; weights: readonly number[] };

// the server draws certificates with the same fonts (backend `libs/render/fonts.ts`)
export const BUNDLED_FONTS: readonly FontOption[] = [
	{ value: "sans", name: "Geist", weights: [400, 500, 600, 700] },
	{ value: "serif", name: "Source Serif", weights: [400, 500, 600, 700] },
	{ value: "script", name: "Dancing Script", weights: [400, 500, 600, 700] },
];

const BUNDLED_CLASS: Record<Exclude<FontFamily, GoogleFontFamily>, string> = {
	sans: "font-sans",
	serif: "font-serif",
	script: "font-script",
};

/** often used on certificates; listed first */
const POPULAR_IDS = [
	"playfair-display",
	"montserrat",
	"great-vibes",
	"cinzel",
	"lobster",
	"cormorant-garamond",
	"roboto",
	"open-sans",
	"poppins",
	"lato",
	"merriweather",
	"lora",
	"eb-garamond",
	"libre-baskerville",
	"pinyon-script",
	"alex-brush",
	"allura",
	"parisienne",
	"sacramento",
	"pacifico",
	"unifrakturcook",
	"raleway",
	"oswald",
	"inter",
];

function isGoogleFont(family: FontFamily): family is GoogleFontFamily {
	return family.startsWith(GOOGLE_PREFIX);
}

export function googleFontFamily(id: string): GoogleFontFamily {
	return `${GOOGLE_PREFIX}${id}`;
}

/** The fonts to choose from: the app's own, the popular ones, then the rest by name. */
export function fontOptions(googleFonts: readonly { id: string; name: string; weights: number[] }[]): FontOption[] {
	const toOption = ({ id, name, weights }: (typeof googleFonts)[number]) => ({
		value: googleFontFamily(id),
		name,
		weights,
	});
	const popular = POPULAR_IDS.flatMap((id) => googleFonts.find((font) => font.id === id) ?? []);
	const rest = googleFonts.filter((font) => !POPULAR_IDS.includes(font.id));
	return [...BUNDLED_FONTS, ...popular.map(toOption), ...rest.map(toOption)];
}

/** Use with `fontFamilyCss`: a font has one or the other. */
export function fontClassName(family: FontFamily): string | undefined {
	return isGoogleFont(family) ? undefined : BUNDLED_CLASS[family];
}

export function fontFamilyCss(family: FontFamily): string | undefined {
	return isGoogleFont(family) ? `'${family}', sans-serif` : undefined;
}

/** The available weight closest to the wanted one. */
export function nearestWeight(weights: readonly number[], wanted: number): number {
	return weights.reduce((best, w) => (Math.abs(w - wanted) < Math.abs(best - wanted) ? w : best), weights[0] ?? wanted);
}

const requested = new Set<string>();

/** Adds the font's stylesheet to the page, once. The browser then downloads only the files it needs. */
export function loadFont(family: FontFamily): void {
	if (!isGoogleFont(family) || requested.has(family)) return;
	requested.add(family);
	const link = document.createElement("link");
	link.rel = "stylesheet";
	link.href = apiUrl(`/v1/public/fonts/${encodeURIComponent(family.slice(GOOGLE_PREFIX.length))}/font.css`);
	link.onerror = () => {
		// tried again the next time it's needed
		link.remove();
		requested.delete(family);
	};
	document.head.append(link);
}
