import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronRightIcon } from "lucide-react";
import { Fragment } from "react";
import { toast } from "@/lib/toast";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useIssuanceMutations } from "@/features/certificates/api/issuance-mutations";
import type { Issuance } from "@/features/certificates/schemas";
import { isApiError } from "@/lib/api-client";

const MANUAL_STEPS = ["1. Add recipients", "2. Preview before issuing"];
// step 1 (upload) is already done once a spreadsheet draft exists
const SPREADSHEET_STEPS = ["1. Upload spreadsheet", "2. Map columns & add recipients", "3. Preview before issuing"];

type IssuanceHeaderProps = { issuance: Issuance; workspaceId: string; step: 0 | 1 };

/** Step trail plus Cancel (discards the draft) and Next / Back. */
export function IssuanceHeader({ issuance, workspaceId, step }: IssuanceHeaderProps) {
	const navigate = useNavigate();
	const { discard } = useIssuanceMutations(workspaceId, issuance.id);
	const isDraft = issuance.status === "draft";
	const steps = issuance.method === "spreadsheet" ? SPREADSHEET_STEPS : MANUAL_STEPS;
	const current = issuance.method === "spreadsheet" ? step + 1 : step;

	function handleDiscard() {
		discard.mutate(undefined, {
			onSuccess: () => {
				toast.success("Draft discarded");
				void navigate({ to: "/certificates" });
			},
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't discard the draft."),
		});
	}

	return (
		<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
			<SidebarTrigger />
			<Separator orientation="vertical" className="h-4" />
			{steps.map((label, i) => (
				<Fragment key={label}>
					{i > 0 && <ChevronRightIcon className="size-4 text-muted-foreground" />}
					<span className={i === current ? "font-medium" : "text-muted-foreground"}>{label}</span>
				</Fragment>
			))}
			{isDraft && (
				<div className="ml-auto flex gap-2">
					<ConfirmDeleteDialog
						title="Discard this draft?"
						description="The recipients you added will be removed. No certificates have been issued."
						onConfirm={handleDiscard}
						trigger={<Button variant="ghost">Cancel</Button>}
					/>
					{step === 0 ? (
						issuance.validRowCount > 0 ? (
							<Button
								nativeButton={false}
								render={<Link to="/certificates/issuance/$issuanceId/preview" params={{ issuanceId: issuance.id }} />}
							>
								Next: Preview
							</Button>
						) : (
							<Button disabled>Next: Preview</Button>
						)
					) : (
						<Button
							variant="outline"
							nativeButton={false}
							render={<Link to="/certificates/issuance/$issuanceId" params={{ issuanceId: issuance.id }} />}
						>
							Back to recipients
						</Button>
					)}
				</div>
			)}
		</header>
	);
}
