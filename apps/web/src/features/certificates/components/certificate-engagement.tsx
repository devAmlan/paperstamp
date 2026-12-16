import { useQuery } from "@tanstack/react-query";
import { DownloadIcon, EyeIcon, Share2Icon } from "lucide-react";
import { certificateEngagementQueryOptions, type EngagementKind } from "@/features/certificates/api/certificate-log-queries";
import { TimelineError, TimelineItem, TimelineSkeleton } from "@/features/certificates/components/certificate-timeline";
import { useSession } from "@/hooks/use-session";
import { CHANNEL_LABELS } from "@/lib/engagement-channels";

const KINDS = [
	{ type: "viewed", label: "Views" },
	{ type: "downloaded", label: "Downloads" },
	{ type: "shared", label: "Shares" },
] as const;

const ICONS = { viewed: EyeIcon, downloaded: DownloadIcon, shared: Share2Icon };
const NUMBER = new Intl.NumberFormat();

function describe({ type, channel }: EngagementKind): string {
	if (type === "viewed") return "Viewed";
	if (type === "downloaded") return channel === "png" ? "Downloaded as an image" : "Downloaded as a PDF";
	if (channel === "link") return "Link copied";
	if (channel === "linkedin_profile") return "Added to a LinkedIn profile";
	return channel ? `Shared on ${CHANNEL_LABELS[channel]}` : "Shared";
}

/** Views, downloads and shares of the certificate's public page. */
export function CertificateEngagement({ certificateId }: { certificateId: string }) {
	const { activeWorkspace } = useSession();
	const engagement = useQuery(certificateEngagementQueryOptions(activeWorkspace.id, certificateId));

	if (engagement.isPending) return <TimelineSkeleton />;
	if (engagement.isError) {
		return <TimelineError message="Couldn't load the engagement." onRetry={() => void engagement.refetch()} />;
	}
	const { counts, events } = engagement.data;
	if (events.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				Nothing yet. Views, downloads and shares of the certificate's public page show up here.
			</p>
		);
	}
	return (
		<div className="flex flex-col gap-6">
			<dl className="grid grid-cols-3 divide-x rounded-lg border">
				{KINDS.map(({ type, label }) => (
					<div key={type} className="flex flex-col gap-0.5 p-3">
						<dt className="text-xs text-muted-foreground">{label}</dt>
						<dd className="text-xl font-semibold tabular-nums">
							{NUMBER.format(counts.filter((c) => c.type === type).reduce((sum, c) => sum + c.count, 0))}
						</dd>
					</div>
				))}
			</dl>
			<section aria-labelledby="latest-engagement" className="flex flex-col gap-4">
				<h3 id="latest-engagement" className="text-sm font-medium">
					Latest
				</h3>
				<ol className="flex flex-col gap-5">
					{events.map((event) => (
						<TimelineItem key={event.id} icon={ICONS[event.type]} occurredAt={event.occurredAt}>
							<p className="font-medium">{describe(event)}</p>
						</TimelineItem>
					))}
				</ol>
			</section>
		</div>
	);
}
