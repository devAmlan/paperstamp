import { z } from "zod";

/** size limit; the server has the same one */
export const MAX_IMAGE_MB = 2;
const ACCEPTED_TYPES = ["image/svg+xml", "image/png", "image/jpeg"] as const;
export const IMAGE_ACCEPT = ACCEPTED_TYPES.join(",");

/** used when an SVG has no intrinsic size */
const FALLBACK_SIZE = 300;

const uploadFileSchema = z
	.instanceof(File)
	.refine((f) => ACCEPTED_TYPES.some((t) => t === f.type), "Only SVG, PNG and JPG files are supported.");

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
	return signature.every((b, i) => bytes[i] === b);
}

/** the declared type can be spoofed, so check the file's leading bytes too */
async function hasMatchingSignature(file: File): Promise<boolean> {
	const head = new Uint8Array(await file.slice(0, 512).arrayBuffer());
	switch (file.type) {
		case "image/png":
			return startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		case "image/jpeg":
			return startsWith(head, [0xff, 0xd8, 0xff]);
		case "image/svg+xml":
			return /^\s*</.test(new TextDecoder().decode(head)) && (await file.text()).includes("<svg");
		default:
			return false;
	}
}

function measure(url: string): Promise<{ width: number; height: number }> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () =>
			resolve({
				width: img.naturalWidth || FALLBACK_SIZE,
				height: img.naturalHeight || FALLBACK_SIZE,
			});
		img.onerror = () => reject(new Error("This image could not be read."));
		img.src = url;
	});
}

/** a validated local image: object URL plus its intrinsic size */
export type ImageFile = { name: string; url: string; width: number; height: number };

export type ReadImageResult = { ok: true; image: ImageFile } | { ok: false; error: string };

/** validates type, size and leading bytes of an SVG/PNG/JPG picked by the user */
export async function readImageFile(input: unknown): Promise<ReadImageResult> {
	const parsed = uploadFileSchema.safeParse(input);
	if (!parsed.success) {
		return { ok: false, error: parsed.error.issues[0]?.message ?? "This file can't be uploaded." };
	}
	const file = parsed.data;
	if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
		return { ok: false, error: `Files must be ${MAX_IMAGE_MB} MB or smaller.` };
	}
	if (!(await hasMatchingSignature(file))) {
		return { ok: false, error: "This file's contents don't match its type." };
	}
	// ponytail: object URLs live for the session; upload to the server and use its URL instead
	const url = URL.createObjectURL(file);
	try {
		const size = await measure(url);
		return { ok: true, image: { name: file.name, url, ...size } };
	} catch (error) {
		URL.revokeObjectURL(url);
		return { ok: false, error: error instanceof Error ? error.message : "This image could not be read." };
	}
}
