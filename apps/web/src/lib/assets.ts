import { z } from "zod";
import { apiUrl } from "@/lib/api-client";

const envSchema = z.object({
	// optional: unset or blank means the API serves the artwork itself
	VITE_ASSETS_URL: z.union([z.url("VITE_ASSETS_URL must be a URL"), z.literal("")]).optional(),
});

/**
 * Assets base URL without a trailing slash: the CDN from `.env` (`VITE_ASSETS_URL`) when set,
 * otherwise the API's public assets route.
 */
const ASSETS_URL = (envSchema.parse(import.meta.env).VITE_ASSETS_URL || apiUrl("/v1/public/assets")).replace(
	/\/+$/,
	"",
);

const BUILTIN_PREFIX = "builtin:";
const BUILTIN_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** file name of a built-in asset (`builtin:<name>`); `undefined` for any other asset id */
function builtinFile(assetId: string): string | undefined {
	if (!assetId.startsWith(BUILTIN_PREFIX)) return undefined;
	const name = assetId.slice(BUILTIN_PREFIX.length);
	return BUILTIN_NAME.test(name) ? `${name}.svg` : undefined;
}

/**
 * Public URL of a built-in asset (`builtin:<name>`, gallery template artwork), or `undefined`
 * for any other asset id.
 */
export function builtinAssetUrl(assetId: string): string | undefined {
	const file = builtinFile(assetId);
	return file && `${ASSETS_URL}/builtin/${file}`;
}

/** Like `builtinAssetUrl`, from the API: it can replace colours (`#rrggbb` → new colour). */
export function recolorableAssetUrl(
	assetId: string,
	colors: Readonly<Record<string, string>> = {},
): string | undefined {
	const file = builtinFile(assetId);
	if (!file) return undefined;
	const pairs = Object.entries(colors).map(([from, to]) => `${from.slice(1)}-${to.slice(1)}`.toLowerCase());
	return apiUrl(`/v1/public/assets/builtin/${file}${pairs.length > 0 ? `?colors=${pairs.join(",")}` : ""}`);
}
