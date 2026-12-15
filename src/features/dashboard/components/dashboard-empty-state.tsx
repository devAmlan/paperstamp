import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { IssueCertificatesButton } from "@/features/certificate-templates";
import { CertificateStats } from "@/features/dashboard/components/certificate-stats";
import { DeliveryChart } from "@/features/dashboard/components/delivery-chart";
import { RecentActivity } from "@/features/activity";
import { RecentCertificates } from "@/features/dashboard/components/recent-certificates";
// import { ValueDelivered } from "@/features/dashboard/components/value-delivered";
import { useCan } from "@/hooks/use-can";

type DashboardEmptyStateProps = { recentCertificatesTable?: ReactNode };

export function DashboardEmptyState({ recentCertificatesTable }: DashboardEmptyStateProps) {
	const can = useCan();
	return (
		<div className="flex flex-col gap-6 p-6">
			<div className="flex items-start justify-between">
				<div>
					<h1 className="text-lg font-semibold">Issuing Overview</h1>
					<p className="text-sm text-muted-foreground">Last 12 months, updated live</p>
				</div>
				<IssueCertificatesButton>
					<PlusIcon /> Issue Certificates
				</IssueCertificatesButton>
			</div>

			<div className="grid gap-6 lg:grid-cols-[1fr_320px]">
				<DeliveryChart />
				<CertificateStats />
			</div>
			{can("activity.view") && <RecentActivity />}
			<RecentCertificates table={recentCertificatesTable} />
			{/* <ValueDelivered /> */}
		</div>
	);
}
