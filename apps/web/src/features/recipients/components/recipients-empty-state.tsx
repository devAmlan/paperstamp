import { PlusIcon, UsersIcon } from "lucide-react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { IssueCertificatesButton } from "@/features/certificate-templates";

export function RecipientsEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center">
			<EmptyIllustration icon={UsersIcon} />
			<div className="flex max-w-lg flex-col gap-2">
				<h2 className="text-xl font-semibold">You have no recipients yet</h2>
				<p className="text-sm text-muted-foreground">
					Recipients appear here once you issue certificates, with their certificates and activity
					in one place.
				</p>
			</div>
			<IssueCertificatesButton variant="outline">
				<PlusIcon /> Issue Certificates
			</IssueCertificatesButton>
		</div>
	);
}
