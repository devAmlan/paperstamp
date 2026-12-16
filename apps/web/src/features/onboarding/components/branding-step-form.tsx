import { type FormEvent, useState } from "react";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import { type Branding, BrandColorField, LogoField, useSaveBranding } from "@/features/workspace-settings";
import { isApiError } from "@/lib/api-client";
import { toast } from "@/lib/toast";

type BrandingStepFormProps = {
	workspaceId: string;
	saved: Branding;
	onBack: () => void;
	onDone: () => void;
};

export function BrandingStepForm({ workspaceId, saved, onBack, onDone }: BrandingStepFormProps) {
	const saveBranding = useSaveBranding(workspaceId);
	const [draft, setDraft] = useState(saved);
	const [isUploading, setIsUploading] = useState(false);

	function handleSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		// saved even when unchanged, so the preselected colour is the one recipients see
		saveBranding.mutate(draft, {
			onSuccess: onDone,
			onError: (error) =>
				toast.error(isApiError(error) ? error.message : "Couldn't save the branding. Please try again."),
		});
	}

	return (
		<form onSubmit={handleSubmit} noValidate>
			{/* disables every control inside */}
			<fieldset className="flex min-w-0 flex-col gap-8" disabled={saveBranding.isPending}>
				<section aria-labelledby="onboarding-logo" className="flex flex-col gap-3">
					<h2 id="onboarding-logo" className="font-sans text-sm font-medium">
						Logo <span className="font-normal text-muted-foreground">(optional)</span>
					</h2>
					<LogoField
						logo={draft.logo}
						onChange={(logo) => setDraft((d) => ({ ...d, logo }))}
						onUploadingChange={setIsUploading}
					/>
				</section>
				<section aria-labelledby="onboarding-brand-color" className="flex flex-col gap-3">
					<h2 id="onboarding-brand-color" className="font-sans text-sm font-medium">
						Brand color
					</h2>
					<BrandColorField value={draft.color} onChange={(color) => setDraft((d) => ({ ...d, color }))} />
				</section>
				<div className="flex gap-2">
					<Button type="button" variant="outline" size="lg" onClick={onBack}>
						Back
					</Button>
					<LoadingButton
						type="submit"
						size="lg"
						className="flex-1"
						isLoading={saveBranding.isPending || isUploading}
						loadingText={isUploading ? "Uploading logo…" : "Saving…"}
					>
						Continue
					</LoadingButton>
				</div>
			</fieldset>
		</form>
	);
}
