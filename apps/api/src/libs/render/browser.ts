import puppeteer, { type Browser, type HTTPRequest, type Page } from "puppeteer-core";
import { googleFontFile } from "@/libs/fonts";
import type { PageSize } from "./design-html";
import { GOOGLE_FONTS_URL } from "./fonts";

const MAX_CONCURRENT = 4;
const RENDER_TIMEOUT_MS = 15_000;

/**
 * Cloudflare bills a hosted browser for as long as it is open (10 minutes a day on the free plan),
 * so it closes when idle. Not sooner than this: the free plan opens one browser per 20 seconds.
 */
const HOSTED_IDLE_MS = 20_000;

/** A local Chrome is used when `CHROME_EXECUTABLE_PATH` is set, otherwise Cloudflare Browser Run. */
const LOCAL_CHROME = process.env.CHROME_EXECUTABLE_PATH;

function openBrowser(): Promise<Browser> {
	if (LOCAL_CHROME) {
		return puppeteer.launch({
			executablePath: LOCAL_CHROME,
			headless: true,
			args: ["--no-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"],
		});
	}
	const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
	const token = process.env.CLOUDFLARE_BROWSER_API_TOKEN;
	if (!accountId || !token) {
		return Promise.reject(
			new Error(
				"Rendering needs CHROME_EXECUTABLE_PATH, or CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_BROWSER_API_TOKEN",
			),
		);
	}
	return puppeteer.connect({
		browserWSEndpoint: `wss://api.cloudflare.com/client/v4/accounts/${accountId}/browser-run/devtools/browser`,
		headers: { Authorization: `Bearer ${token}` },
	});
}

let browser: Promise<Browser> | undefined;

/** One shared headless Chromium, (re)opened on demand. */
function getBrowser(): Promise<Browser> {
	browser ??= openBrowser()
		.then((instance) => {
			instance.on("disconnected", () => {
				browser = undefined;
			});
			console.log("✅ [render] browser started");
			return instance;
		})
		.catch((err: unknown) => {
			browser = undefined;
			throw err;
		});
	return browser;
}

let active = 0;
const waiting: (() => void)[] = [];
let idleTimer: NodeJS.Timeout | undefined;

/** Runs `work` once a render slot is free (at most `MAX_CONCURRENT` pages at a time). */
async function withSlot<T>(work: () => Promise<T>): Promise<T> {
	if (active >= MAX_CONCURRENT) await new Promise<void>((resolve) => waiting.push(resolve));
	active++;
	clearTimeout(idleTimer);
	try {
		return await work();
	} finally {
		active--;
		waiting.shift()?.();
		if (!LOCAL_CHROME && active === 0) {
			clearTimeout(idleTimer);
			idleTimer = setTimeout(() => {
				if (active === 0) void closeRenderer();
			}, HOSTED_IDLE_MS);
		}
	}
}

/** Answers a page's requests: no network, only inlined images and Google font files. */
async function answer(request: HTTPRequest): Promise<void> {
	const url = request.url();
	if (url.startsWith("data:")) return request.continue();
	if (!url.startsWith(GOOGLE_FONTS_URL)) return request.abort();
	const [id = "", file = ""] = url.slice(GOOGLE_FONTS_URL.length).split("/");
	const font = await googleFontFile(id, file);
	if (!font) return request.abort();
	return request.respond({
		contentType: "font/woff2",
		headers: { "Access-Control-Allow-Origin": "*" },
		body: font,
	});
}

async function withPage<T>(
	html: string,
	page: PageSize,
	scale: number,
	capture: (tab: Page) => Promise<T>,
): Promise<T> {
	return withSlot(async () => {
		const tab = await (await getBrowser()).newPage();
		try {
			let fontError: unknown;
			tab.setDefaultTimeout(RENDER_TIMEOUT_MS);
			await tab.setRequestInterception(true);
			tab.on("request", (request) => {
				answer(request).catch((err: unknown) => {
					console.error("❌ [render] font:", err instanceof Error ? err.message : err);
					fontError = err;
					request.abort().catch(() => undefined);
				});
			});
			await tab.setViewport({ width: page.width, height: page.height, deviceScaleFactor: scale });
			await tab.setContent(html, { waitUntil: "load", timeout: RENDER_TIMEOUT_MS });
			// runs in the page (a string: the backend has no DOM types)
			// laid out first, so the fonts in use have started loading
			await tab.evaluate("document.body.offsetHeight; document.fonts.ready.then(() => true)");
			// better no certificate yet than one in the wrong font
			if (fontError) throw fontError;
			return await capture(tab);
		} finally {
			await tab.close().catch(() => undefined);
		}
	});
}

/** PNG of the page at `dpi` (96 = 1 page px per image px). */
export async function renderPng(html: string, page: PageSize, dpi = 150): Promise<Uint8Array> {
	return withPage(html, page, dpi / 96, (tab) =>
		tab.screenshot({ type: "png", clip: { x: 0, y: 0, width: page.width, height: page.height } }),
	);
}

/** Single-page PDF the exact size of the page, vector text included. */
export async function renderPdf(html: string, page: PageSize): Promise<Uint8Array> {
	return withPage(html, page, 1, (tab) =>
		tab.pdf({
			width: `${page.width}px`,
			height: `${page.height}px`,
			printBackground: true,
			pageRanges: "1",
			preferCSSPageSize: true,
		}),
	);
}

/** Closes the shared browser (tests, shutdown). */
export async function closeRenderer(): Promise<void> {
	const current = browser;
	browser = undefined;
	if (current) await (await current).close().catch(() => undefined);
}
