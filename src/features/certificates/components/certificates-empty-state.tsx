import { FileBadgeIcon, PlusIcon, SearchIcon } from "lucide-react";
import { IssueCertificatesButton } from "@/features/certificate-templates";

export function CertificatesEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 px-6 py-24 text-center">
			<div aria-hidden className="relative">
				<div className="flex h-28 w-40 flex-col rounded-xl border bg-muted/40 shadow-sm">
					<div className="flex gap-1 border-b px-2.5 py-2">
						<span className="size-1.5 rounded-full bg-muted-foreground/30" />
						<span className="size-1.5 rounded-full bg-muted-foreground/30" />
						<span className="size-1.5 rounded-full bg-muted-foreground/30" />
					</div>
					<div className="flex flex-1 items-center px-5">
						<FileBadgeIcon className="size-10 text-primary/50" strokeWidth={1.25} />
					</div>
				</div>
				<div className="absolute -right-6 -bottom-4 flex size-16 items-center justify-center rounded-full border bg-background shadow-sm">
					<SearchIcon className="size-8 text-primary/60" strokeWidth={1.5} />
				</div>
			</div>
			<div className="flex max-w-md flex-col gap-2">
				<h2 className="text-xl font-semibold">You have no issued certificates yet</h2>
				<p className="text-sm text-muted-foreground">
					This is where you'll manage the certificates you issue — view, delete, or export
					them as PDFs.
				</p>
			</div>
			<IssueCertificatesButton variant="outline">
				<PlusIcon /> Issue Certificates
			</IssueCertificatesButton>
		</div>
	);
}
