import {
	DeleteObjectCommand,
	GetObjectCommand,
	NoSuchKey,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";

function requireEnv(key: string): string {
	const value = process.env[key];
	if (!value) throw new Error(`Missing required env var: ${key}`);
	return value;
}

let client: S3Client | undefined;

/** R2's S3 API, or `R2_ENDPOINT` for another S3-compatible server (local development). */
function endpoint(): string {
	return (
		process.env.R2_ENDPOINT ||
		`https://${requireEnv("CLOUDFLARE_ACCOUNT_ID")}.r2.cloudflarestorage.com`
	);
}

/** Shared client for Cloudflare R2, created on first use so processes that never touch storage don't need its env. */
function s3(): S3Client {
	client ??= new S3Client({
		region: "auto",
		endpoint: endpoint(),
		forcePathStyle: true,
		credentials: {
			accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
			secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
		},
	});
	return client;
}

/** Bucket for app assets (`R2_BUCKET`). */
export function assetsBucket(): string {
	return requireEnv("R2_BUCKET");
}

/** Public base URL objects are served from (`ASSETS_CDN_URL`), without a trailing slash. */
export function assetsBaseUrl(): string {
	return requireEnv("ASSETS_CDN_URL").replace(/\/+$/, "");
}

/** Uploads a publicly readable asset (served through `ASSETS_CDN_URL`). */
export async function putPublicAsset({
	key,
	body,
	contentType,
	cacheControl,
}: {
	key: string;
	body: string | Uint8Array;
	contentType: string;
	cacheControl: string;
}): Promise<void> {
	await s3().send(
		new PutObjectCommand({
			Bucket: assetsBucket(),
			Key: key,
			Body: body,
			ContentType: contentType,
			CacheControl: cacheControl,
		}),
	);
}

/** Uploads a private object: no public cache headers, read back only through the API. */
export async function putPrivateObject({
	key,
	body,
	contentType,
}: {
	key: string;
	body: Uint8Array;
	contentType: string;
}): Promise<void> {
	await s3().send(
		new PutObjectCommand({
			Bucket: assetsBucket(),
			Key: key,
			Body: body,
			ContentType: contentType,
		}),
	);
}

/** Deletes an object for good; fine if the key does not exist. */
export async function deleteObject(key: string): Promise<void> {
	await s3().send(new DeleteObjectCommand({ Bucket: assetsBucket(), Key: key }));
}

/** Reads an object's bytes with the app's credentials; `null` if the key does not exist. */
export async function getObjectBytes(key: string): Promise<Uint8Array | null> {
	try {
		const out = await s3().send(new GetObjectCommand({ Bucket: assetsBucket(), Key: key }));
		return (await out.Body?.transformToByteArray()) ?? null;
	} catch (err) {
		if (err instanceof NoSuchKey) return null;
		throw err;
	}
}

/** Reads a text object (e.g. an SVG) with the app's credentials; `null` if the key does not exist. */
export async function getTextObject(
	key: string,
): Promise<{ body: string; contentType: string } | null> {
	try {
		const out = await s3().send(new GetObjectCommand({ Bucket: assetsBucket(), Key: key }));
		const body = await out.Body?.transformToString("utf-8");
		if (body === undefined) return null;
		return { body, contentType: out.ContentType ?? "application/octet-stream" };
	} catch (err) {
		if (err instanceof NoSuchKey) return null;
		throw err;
	}
}
