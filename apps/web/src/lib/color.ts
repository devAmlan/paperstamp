import { z } from "zod";

export const hexColorSchema = z
	.string()
	.trim()
	.regex(/^#[0-9a-f]{6}$/i, "Use a 6-digit hex colour like #4F39F6")
	.transform((v) => v.toUpperCase());

/** relative luminance per WCAG, for a validated #RRGGBB colour */
function luminance(hex: string): number {
	const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
	const [r = 0, g = 0, b = 0] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** text colour (black or white) that reads best on `hex` */
export function readableOn(hex: string): "#000000" | "#FFFFFF" {
	const l = luminance(hex);
	const contrastWithWhite = 1.05 / (l + 0.05);
	const contrastWithBlack = (l + 0.05) / 0.05;
	return contrastWithWhite >= contrastWithBlack ? "#FFFFFF" : "#000000";
}
