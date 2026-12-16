import { createRoute } from "@hono/zod-openapi";
import { streamSSE } from "hono/streaming";
import { openApiErrorResponses } from "@/libs/errors/errorResponses";
import { subscribeWorkspace, type WorkspaceEvent } from "@/libs/events";
import { can } from "@/libs/rbac";
import { findForMember } from "@/repositories/workspace";
import type { eventsApi } from "./index";
import { EventStreamSchema } from "./schema";

/** a comment line this often keeps proxies and load balancers from closing an idle stream */
const KEEPALIVE_MS = 25_000;

const route = createRoute({
	method: "get",
	tags: ["events"],
	summary: "Live workspace events",
	description:
		"A Server-Sent Events stream of changes in the active workspace (certificates issued, approved, rejected or deleted; issuing progress). Clients refetch what they show. The stream closes once the caller is removed from the workspace or their role changes; reconnect then, and after switching workspace.",
	path: "/",
	responses: {
		200: {
			description: "The event stream",
			content: { "text/event-stream": { schema: EventStreamSchema } },
		},
		...openApiErrorResponses,
	},
});

/**
 * Streams the workspace's events. A stream outlives the request that authorized it, so membership
 * is re-checked before every event and on every keepalive: once the caller is removed or their role
 * changes, nothing more is sent and the stream closes (reconnecting resolves them afresh).
 */
export const registerGetEvents = (api: typeof eventsApi) =>
	api.openapi(route, (c) => {
		const userId = c.get("user").id;
		const { id: workspaceId, role } = c.get("workspace");
		// everything but permission changes is about certificates
		const seesCertificates = can(role, "certificate", "view");
		const isStillAllowed = async () => {
			try {
				return (await findForMember(workspaceId, userId))?.role === role;
			} catch (err) {
				// can't tell, so send nothing; the client reconnects
				console.error(
					"❌ [events] membership check failed:",
					err instanceof Error ? err.message : err,
				);
				return false;
			}
		};
		// tell Nginx not to buffer, or events arrive in batches
		c.header("X-Accel-Buffering", "no");
		c.header("Cache-Control", "no-cache, no-transform");
		return streamSSE(c, async (stream) => {
			const queue: (WorkspaceEvent & { at: string })[] = [];
			let wake: (() => void) | undefined;
			let isKeepaliveDue = false;
			const unsubscribe = subscribeWorkspace(workspaceId, (event) => {
				if (!seesCertificates && event.type !== "permissions.changed") return;
				queue.push(event);
				wake?.();
			});
			const keepalive = setInterval(() => {
				isKeepaliveDue = true;
				wake?.();
			}, KEEPALIVE_MS);
			stream.onAbort(() => wake?.());

			try {
				await stream.writeSSE({ event: "ready", data: JSON.stringify({ workspaceId }) });
				while (!stream.aborted) {
					const event = queue.shift();
					if (!event && !isKeepaliveDue) {
						await new Promise<void>((resolve) => {
							wake = resolve;
						});
						wake = undefined;
						continue;
					}
					if (!(await isStillAllowed())) break;
					if (event) {
						await stream.writeSSE({ event: event.type, data: JSON.stringify(event) });
					} else {
						isKeepaliveDue = false;
						await stream.write(": keepalive\n\n");
					}
				}
			} finally {
				clearInterval(keepalive);
				unsubscribe();
			}
		});
	});
