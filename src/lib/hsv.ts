/** hue 0–360, saturation and brightness 0–100 */
export type Hsv = { h: number; s: number; v: number };

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** `#rrggbb` in lower case from `#rgb` or `#rrggbb`, with or without `#`; `undefined` if it's neither */
export function parseHex(text: string): string | undefined {
	const digits = HEX.exec(text.trim())?.[1]?.toLowerCase();
	if (digits === undefined) return undefined;
	return `#${digits.length === 3 ? digits.replace(/./g, "$&$&") : digits}`;
}

/** Expects `#rrggbb`. */
export function hexToHsv(hex: string): Hsv {
	const value = Number.parseInt(hex.slice(1), 16);
	const r = ((value >> 16) & 255) / 255;
	const g = ((value >> 8) & 255) / 255;
	const b = (value & 255) / 255;
	const max = Math.max(r, g, b);
	const range = max - Math.min(r, g, b);
	let h = 0;
	if (range > 0) {
		if (max === r) h = ((g - b) / range + 6) % 6;
		else if (max === g) h = (b - r) / range + 2;
		else h = (r - g) / range + 4;
	}
	return { h: h * 60, s: max === 0 ? 0 : (range / max) * 100, v: max * 100 };
}

export function hsvToHex({ h, s, v }: Hsv): string {
	const channel = (n: number) => {
		const k = (n + h / 60) % 6;
		const value = (v / 100) * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)));
		return Math.round(value * 255)
			.toString(16)
			.padStart(2, "0");
	};
	return `#${channel(5)}${channel(3)}${channel(1)}`;
}
