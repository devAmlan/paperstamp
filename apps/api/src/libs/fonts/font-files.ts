import { z } from "zod";
import { getObjectBytes, putPrivateObject } from "@/libs/s3";
import { findGoogleFont } from "./google-fonts";

/**
 * Google Fonts files, downloaded from Fontsource the first time they're used and kept in S3 from
 * then on, so a certificate keeps its look if the font changes or disappears upstream.
 */
const API_URL = "https://api.fontsource.org/v1/fonts";
const CDN_URL = "https://cdn.jsdelivr.net/fontsource/fonts";
const DOWNLOAD_TIMEOUT_MS = 8_000;
/** font files are split by script; most are 10–50 KB */
const MAX_CACHED_FILES = 200;

const fontInfoSchema = z.object({
	version: z.string().regex(/^[\w.-]+$/),
	weights: z.array(z.number().int()),
	/** part of the font → the characters in it */
	unicodeRange: z.record(z.string().regex(/^[a-z0-9-]+$/), z.string().regex(/^[U+0-9a-f,?\s-]+$/i)),
});
type FontInfo = z.infer<typeof fontInfoSchema>;

const upstreamSchema = z.object({
	npmVersion: z.string(),
	weights: z.array(z.number().int()),
	unicodeRange: z.record(z.string(), z.string()),
});

async function download(url: string): Promise<Response> {
	const res = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
	if (!res.ok) throw new Error(`Font download failed (${res.status}): ${url}`);
	return res;
}

/** Keeps a downloaded file; if that fails the font still works, and is downloaded again next time. */
async function store(key: string, body: Uint8Array, contentType: string): Promise<void> {
	try {
		await putPrivateObject({ key, body, contentType });
	} catch (err) {
		console.error("❌ [fonts] not stored:", key, err instanceof Error ? err.message : err);
	}
}

async function loadInfo(id: string): Promise<FontInfo> {
	const key = `fonts/${id}/font.json`;
	const stored = await getObjectBytes(key);
	if (stored) return fontInfoSchema.parse(JSON.parse(new TextDecoder().decode(stored)));
	const upstream = upstreamSchema.parse(await (await download(`${API_URL}/${id}`)).json());
	const info = fontInfoSchema.parse({
		version: upstream.npmVersion,
		weights: upstream.weights,
		// numbered parts are listed as `[12]`, but their files are named `12-…`
		unicodeRange: Object.fromEntries(
			Object.entries(upstream.unicodeRange).map(([part, range]) => [
				part.replace(/^\[(\d+)\]$/, "$1"),
				range,
			]),
		),
	});
	await store(key, new TextEncoder().encode(JSON.stringify(info)), "application/json");
	return info;
}

async function loadFile(id: string, file: string): Promise<Uint8Array> {
	const key = `fonts/${id}/${file}`;
	const stored = await getObjectBytes(key);
	if (stored) return stored;
	const { version } = await fontInfo(id);
	const res = await download(`${CDN_URL}/${id}@${version}/${file}`);
	const bytes = new Uint8Array(await res.arrayBuffer());
	await store(key, bytes, "font/woff2");
	return bytes;
}

/** Remembers what `load` returns, and shares it between simultaneous callers; failures are retried. */
function remember<T>(
	cache: Map<string, Promise<T>>,
	key: string,
	load: () => Promise<T>,
): Promise<T> {
	const known = cache.get(key);
	if (known) return known;
	const loading = load();
	cache.set(key, loading);
	loading.catch(() => cache.delete(key));
	const oldest = cache.keys().next().value;
	if (cache.size > MAX_CACHED_FILES && oldest !== undefined) cache.delete(oldest);
	return loading;
}

const infoCache = new Map<string, Promise<FontInfo>>();
const fileCache = new Map<string, Promise<Uint8Array>>();

function fontInfo(id: string): Promise<FontInfo> {
	return remember(infoCache, id, () => loadInfo(id));
}

function fileName(part: string, weight: number): string {
	return `${part}-${weight}-normal.woff2`;
}

/**
 * `@font-face` rules of a Google font, as the family `google:<id>`. Browsers only download the
 * files whose weight and characters the page uses. `null` if there's no such font.
 */
export async function googleFontCss(id: string, baseUrl: string): Promise<string | null> {
	if (!findGoogleFont(id)) return null;
	const { weights, unicodeRange } = await fontInfo(id);
	return weights
		.flatMap((weight) =>
			Object.entries(unicodeRange).map(
				([part, range]) =>
					`@font-face{font-family:'google:${id}';font-style:normal;font-display:swap;font-weight:${weight};src:url(${baseUrl}${fileName(part, weight)}) format('woff2');unicode-range:${range};}`,
			),
		)
		.join("\n");
}

/** One file of a Google font, as named in `googleFontCss`; `null` if the font has no such file. */
export async function googleFontFile(id: string, file: string): Promise<Uint8Array | null> {
	if (!findGoogleFont(id)) return null;
	const { weights, unicodeRange } = await fontInfo(id);
	const isKnown = weights.some((weight) =>
		Object.keys(unicodeRange).some((part) => fileName(part, weight) === file),
	);
	return isKnown ? remember(fileCache, `${id}/${file}`, () => loadFile(id, file)) : null;
}
