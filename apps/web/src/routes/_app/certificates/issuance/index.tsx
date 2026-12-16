import { createFileRoute } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";
import { Fragment } from "react";
import { z } from "zod";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { SpreadsheetUpload } from "@/features/certificates/components/spreadsheet-upload";

export const Route = createFileRoute("/_app/certificates/issuance/")({
	validateSearch: z.object({ templateId: z.string().optional() }),
	component: IssuancePage,
});

/** Step 1 of a spreadsheet issuance; uploading creates the draft at /certificates/issuance/$issuanceId */
const SPREADSHEET_STEPS = ["1. Upload spreadsheet", "2. Map columns & add recipients", "3. Preview before issuing"];

function IssuancePage() {
	const { templateId } = Route.useSearch();

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				{SPREADSHEET_STEPS.map((step, i) => (
					<Fragment key={step}>
						{i > 0 && <ChevronRightIcon className="size-4 text-muted-foreground" />}
						<span className={i === 0 ? "font-medium" : "text-muted-foreground"}>{step}</span>
					</Fragment>
				))}
			</header>
			<SpreadsheetUpload templateId={templateId} />
		</>
	);
}
