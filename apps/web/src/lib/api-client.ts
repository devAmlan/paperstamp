import { z } from "zod";

const envSchema = z.object({
	// blank means same origin: in production the web Worker forwards `/v1/*` to the API
	VITE_API_URL: z.union([
		z.url("VITE_API_URL must be the backend URL, e.g. http://localhost:1338, or blank"),
		z.literal(""),
	]),
});

/** Backend base URL from `.env` (`VITE_API_URL`), without a trailing slash; empty for same origin. */
const API_URL = envSchema.parse(import.meta.env).VITE_API_URL.replace(/\/+$/, "");

const apiErrorBodySchema = z.object({
	code: z.string(),
	message: z.string(),
	requestId: z.string().optional(),
});

/** Non-2xx response from the backend, carrying its standard error body. */
export class ApiError extends Error {
	readonly status: number;
	readonly code: string;
	readonly requestId: string | undefined;

	constructor({
		status,
		code,
		message,
		requestId,
	}: {
		status: number;
		code: string;
		message: string;
		requestId?: string;
	}) {
		super(message);
		this.name = "ApiError";
		this.status = status;
		this.code = code;
		this.requestId = requestId;
	}
}

/** Absolute URL of an API path, for requests the browser makes itself (e.g. `<img src>`). */
export function apiUrl(path: string): string {
	return `${API_URL}${path}`;
}

export function isApiError(error: unknown, status?: number): error is ApiError {
	return error instanceof ApiError && (status === undefined || error.status === status);
}

type ApiRequest<T> = {
	method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	body?: unknown;
	/** extra request headers, e.g. `Idempotency-Key` */
	headers?: Record<string, string>;
	schema: z.ZodType<T>;
};

type ApiRequestNoContent = {
	method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
	body?: unknown;
	headers?: Record<string, string>;
	schema?: undefined;
};

const UNREACHABLE_MESSAGE = "Can't reach the server. Check your connection and try again.";

/** True when the backend couldn't be reached at all (offline, down, or a proxy/gateway error). */
export function isServerUnreachable(error: unknown): boolean {
	return error instanceof ApiError && error.code === "SERVER_UNREACHABLE";
}

async function toApiError(res: Response): Promise<ApiError> {
	if (res.status === 502 || res.status === 503 || res.status === 504) {
		return new ApiError({ status: res.status, code: "SERVER_UNREACHABLE", message: UNREACHABLE_MESSAGE });
	}
	const parsed = apiErrorBodySchema.safeParse(await res.json().catch(() => null));
	if (parsed.success) {
		return new ApiError({ status: res.status, ...parsed.data });
	}
	return new ApiError({
		status: res.status,
		code: "UNKNOWN",
		message: "Something went wrong. Please try again.",
	});
}

/**
 * Calls the backend with the session cookie and validates the JSON response with `schema`.
 * Without a schema the response body is ignored (e.g. 204 No Content).
 * Throws `ApiError` on non-2xx responses.
 */
export async function apiFetch<T>(path: string, request: ApiRequest<T>): Promise<T>;
export async function apiFetch(path: string, request?: ApiRequestNoContent): Promise<void>;
export async function apiFetch<T>(
	path: string,
	{ method = "GET", body, headers, schema }: Partial<ApiRequest<T>> = {},
): Promise<T | undefined> {
	// a FormData body (file uploads) goes as multipart; the browser sets its boundary header
	const isForm = body instanceof FormData;
	let res: Response;
	try {
		res = await fetch(`${API_URL}${path}`, {
			method,
			credentials: "include",
			headers: { ...(body === undefined || isForm ? {} : { "Content-Type": "application/json" }), ...headers },
			body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
		});
	} catch {
		// fetch only rejects on network failure (server down, offline, CORS)
		throw new ApiError({ status: 0, code: "SERVER_UNREACHABLE", message: UNREACHABLE_MESSAGE });
	}

	if (!res.ok) {
		throw await toApiError(res);
	}
	if (!schema) {
		return undefined;
	}
	return schema.parse(await res.json());
}

/**
 * Downloads a file from the API (with the session cookie) and saves it through the browser,
 * using the server's `Content-Disposition` file name when present. Throws `ApiError` like
 * `apiFetch`, so failures show in place instead of navigating to an error page.
 */
export async function apiDownload(
	path: string,
	fallbackName: string,
	request: { method?: "GET" | "POST"; body?: unknown } = {},
): Promise<void> {
	let res: Response;
	try {
		res = await fetch(`${API_URL}${path}`, {
			method: request.method ?? "GET",
			credentials: "include",
			headers: request.body === undefined ? undefined : { "Content-Type": "application/json" },
			body: request.body === undefined ? undefined : JSON.stringify(request.body),
		});
	} catch {
		throw new ApiError({ status: 0, code: "SERVER_UNREACHABLE", message: UNREACHABLE_MESSAGE });
	}
	if (!res.ok) throw await toApiError(res);

	const disposition = res.headers.get("Content-Disposition") ?? "";
	const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName;
	const url = URL.createObjectURL(await res.blob());
	const link = document.createElement("a");
	link.href = url;
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 0);
}
