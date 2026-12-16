import { Link } from "@tanstack/react-router";
import { FileDownIcon, ListChecksIcon, MousePointerClickIcon, PackageIcon } from "lucide-react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { Button } from "@/components/ui/button";
import { EXPORT_RETENTION_DAYS } from "@/features/export-history/api/exports";

const STEPS = [
	{ icon: ListChecksIcon, text: "Select certificates in the list" },
	{ icon: MousePointerClickIcon, text: "Click Export and pick a format" },
	{ icon: PackageIcon, text: "Find the file here to download again" },
];

export function ExportHistoryEmptyState() {
	return (
		<div className="flex flex-col items-center justify-center gap-6 px-6 py-20 text-center">
			<EmptyIllustration icon={FileDownIcon} />
			<div className="flex max-w-md flex-col gap-2">
				<h2 className="text-xl font-semibold">No exports yet</h2>
				<p className="text-sm text-muted-foreground">
					Every CSV, JSON or ZIP of certificates you export is saved here for {EXPORT_RETENTION_DAYS} days,
					so you can download it again without exporting twice.
				</p>
			</div>
			<ol className="grid w-full max-w-xl gap-3 sm:grid-cols-3">
				{STEPS.map(({ icon: Icon, text }, i) => (
					<li key={text} className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 px-3 py-4">
						<span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
							<Icon className="size-4" />
						</span>
						<span className="text-xs text-muted-foreground">
							<span className="font-medium text-foreground">{i + 1}.</span> {text}
						</span>
					</li>
				))}
			</ol>
			<Button variant="outline" nativeButton={false} render={<Link to="/certificates" />}>
				Go to Certificates
			</Button>
		</div>
	);
}
