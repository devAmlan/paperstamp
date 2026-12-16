type Env = {
	/** where the API runs, e.g. `https://<service>.onrender.com`; set in `wrangler.jsonc` */
	API_ORIGIN: string;
};

/**
 * Runs only for `/v1/*` (`run_worker_first` in `wrangler.jsonc`); Cloudflare serves everything else
 * from the static build. Forwarding the API through the site's own origin keeps the session cookie
 * first-party. Responses are passed through as streams, so live updates (SSE) work.
 */
export default {
	async fetch(request, env) {
		if (!env.API_ORIGIN) {
			return Response.json(
				{ code: "INTERNAL_SERVER_ERROR", message: "API_ORIGIN is not configured" },
				{ status: 500 },
			);
		}
		const { pathname, search } = new URL(request.url);
		const headers = new Headers(request.headers);
		// replaces whatever the client sent, so it can't fake its address
		headers.set("X-Forwarded-For", request.headers.get("CF-Connecting-IP") ?? "");
		return fetch(
			new Request(new URL(`${pathname}${search}`, env.API_ORIGIN), {
				method: request.method,
				headers,
				body: request.body,
				redirect: "manual",
			}),
		);
	},
} satisfies ExportedHandler<Env>;
