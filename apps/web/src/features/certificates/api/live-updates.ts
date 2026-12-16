import { sessionKeys } from "@/lib/session";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useEffectEvent } from "react";
import { toast } from "@/lib/toast";
import { z } from "zod";
import { certificateKeys } from "@/features/certificates/api/certificate-queries";
import { issuanceKeys } from "@/features/certificates/api/issuance-queries";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { apiUrl } from "@/lib/api-client";
import { workspaceKeys } from "@/lib/workspace";

const certificatesChangedSchema = z.object({
	type: z.literal("certificates.changed"),
	reason: z.enum(["issued", "submitted_for_approval", "approved", "rejected", "resubmitted", "deleted"]),
	count: z.number(),
	actorId: z.string().nullable(),
	issuanceId: z.string().optional(),
});

const issuanceProgressSchema = z.object({
	type: z.literal("issuance.progress"),
	issuanceId: z.string(),
	status: z.enum(["running", "succeeded", "failed"]),
	processed: z.number(),
	total: z.number(),
});

function parse<T>(schema: z.ZodType<T>, event: Event): T | null {
	if (!(event instanceof MessageEvent) || typeof event.data !== "string") return null;
	try {
		const result = schema.safeParse(JSON.parse(event.data));
		return result.success ? result.data : null;
	} catch {
		return null;
	}
}

const plural = (count: number) => (count === 1 ? "1 certificate" : `${count} certificates`);

/**
 * Keeps the app live: listens to the active workspace's event stream (`GET /v1/events`) and
 * refetches what changed (certificate lists and details, the usage meter, issuing progress), so
 * other people's changes show up without a reload. Mount once, in the signed-in layout.
 * ponytail: a notification centre will take over the toasts later.
 */
export function useWorkspaceLiveUpdates() {
	const { activeWorkspace, user } = useSession();
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const workspaceId = activeWorkspace.id;
	// the people who approve get told when certificates wait for approval
	const isOwner = useCan()("certificate.approve");

	// reads the latest role and user without reconnecting the stream when they change
	const notify = useEffectEvent((change: z.infer<typeof certificatesChangedSchema>) => {
		if (change.actorId === user.id) return;
		if (change.reason === "submitted_for_approval" || change.reason === "resubmitted") {
			if (!isOwner) return;
			// one toast per issuance, updated as its batches arrive
			toast.info("Certificates are waiting for your approval", {
				id: `approval-${change.issuanceId ?? "resubmitted"}`,
				action: {
					label: "Review",
					onClick: () => void navigate({ to: "/certificates", search: { status: ["pending_approval"] } }),
				},
			});
		} else if (!isOwner && (change.reason === "approved" || change.reason === "rejected")) {
			toast.info(`${plural(change.count)} ${change.reason === "approved" ? "approved and issued" : "rejected"} by the owner`);
		}
	});

	useEffect(() => {
		const source = new EventSource(apiUrl("/v1/events"), { withCredentials: true });
		let hasDisconnected = false;

		const refreshCertificates = () =>
			Promise.all([
				queryClient.invalidateQueries({ queryKey: certificateKeys.lists(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: [...certificateKeys.all, "detail", workspaceId] }),
				queryClient.invalidateQueries({ queryKey: workspaceKeys.usage(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: workspaceKeys.onboarding(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: workspaceKeys.dashboard(workspaceId) }),
				queryClient.invalidateQueries({ queryKey: workspaceKeys.activity(workspaceId) }),
			]);

		source.addEventListener("ready", () => {
			// events sent while we were disconnected are lost: catch up once
			if (hasDisconnected) void refreshCertificates();
			hasDisconnected = false;
		});
		source.addEventListener("error", () => {
			hasDisconnected = true;
		});

		source.addEventListener("certificates.changed", (event) => {
			const change = parse(certificatesChangedSchema, event);
			if (!change) return;
			void refreshCertificates();
			notify(change);
		});

		// a new team action in the activity feed: refetch the feed and the unread badge
		source.addEventListener("activity.created", () => {
			void queryClient.invalidateQueries({ queryKey: workspaceKeys.activity(workspaceId) });
		});

		// the owner changed who may do what: refetch this session's permissions
		source.addEventListener("permissions.changed", () => {
			void queryClient.invalidateQueries({ queryKey: sessionKeys.all });
		});

		source.addEventListener("issuance.progress", (event) => {
			const progress = parse(issuanceProgressSchema, event);
			if (!progress) return;
			void queryClient.invalidateQueries({ queryKey: issuanceKeys.job(workspaceId, progress.issuanceId) });
			if (progress.status !== "running") {
				void queryClient.invalidateQueries({
					queryKey: issuanceKeys.detail(workspaceId, progress.issuanceId),
					exact: true,
				});
			}
		});

		return () => source.close();
	}, [workspaceId, queryClient]);
}
