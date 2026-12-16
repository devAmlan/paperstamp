/** five-point star polygon centred on (cx, cy) */
export function svgStar(cx: number, cy: number, outer: number, fill: string): string {
	const inner = outer * 0.45;
	const points = Array.from({ length: 10 }, (_, i) => {
		const r = i % 2 === 0 ? outer : inner;
		const angle = (Math.PI / 5) * i - Math.PI / 2;
		return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
	});
	return `<polygon points="${points.join(" ")}" fill="${fill}"/>`;
}

export function svgDocument(width: number, height: number, body: string): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body}</svg>`;
}

/** replaces colours (lower-case `#rrggbb` → new colour). The server renderer does the same. */
export function recolorSvg(svg: string, colors: Readonly<Record<string, string>>): string {
	return svg.replace(/#[0-9a-f]{6}\b/gi, (color) => colors[color.toLowerCase()] ?? color);
}

export function svgDataUrl(svg: string): string {
	return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
