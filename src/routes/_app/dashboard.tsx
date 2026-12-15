import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
	type CertificateListParams,
	certificateListQueryOptions,
	RecentCertificateTable,
	RecentCertificateTableSkeleton,
	toIssuedCertificate,
} from "@/features/certificates";
import { DashboardEmptyState } from "@/features/dashboard/components/dashboard-empty-state";
import { useSession } from "@/hooks/use-session";

export const Route = createFileRoute("/_app/dashboard")({ component: DashboardPage });

/** the 10 newest certificates (drafts are listed in All Certificates only) */
const RECENT_PARAMS = { limit: 10, offset: 0, sort: "-createdAt", statusNot: ["draft"] } satisfies CertificateListParams;

function DashboardPage() {
	const { activeWorkspace } = useSession();
	const recent = useQuery(certificateListQueryOptions(activeWorkspace.id, RECENT_PARAMS));

	// undefined shows the "issue your first certificates" empty state
	let recentTable: ReactNode;
	if (recent.isPending) {
		recentTable = <RecentCertificateTableSkeleton rows={RECENT_PARAMS.limit} />;
	} else if (recent.isError) {
		recentTable = (
			<div role="alert" className="flex min-h-40 items-center justify-center gap-3 text-sm text-muted-foreground">
				Couldn't load recent certificates.
				<Button variant="outline" size="sm" onClick={() => void recent.refetch()}>
					Try again
				</Button>
			</div>
		);
	} else if (recent.data.data.length > 0) {
		recentTable = <RecentCertificateTable certificates={recent.data.data.map(toIssuedCertificate)} />;
	}

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<span className="font-medium">Dashboard</span>
				<span className="ml-auto rounded-md border bg-muted px-3 py-1.5 text-sm text-muted-foreground">
					Starter Plan 250 certificates / yr.
				</span>
			</header>
			<div className="flex-1 overflow-y-auto">
				<DashboardEmptyState recentCertificatesTable={recentTable} />
			</div>
		</>
	);
}
