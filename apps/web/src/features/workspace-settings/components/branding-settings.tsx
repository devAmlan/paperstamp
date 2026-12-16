import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "@/lib/toast";
import { SettingsSection } from "@/components/shared/settings-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { type Branding, brandingQueryOptions, useSaveBranding } from "@/features/workspace-settings/api/branding";
import { BrandColorField } from "@/features/workspace-settings/components/brand-color-field";
import { BrandingPreview } from "@/features/workspace-settings/components/branding-preview";
import { LogoField } from "@/features/workspace-settings/components/logo-field";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";

export function BrandingSettings() {
	const { activeWorkspace } = useSession();
	const branding = useQuery(brandingQueryOptions(activeWorkspace.id));

	if (branding.isPending) {
		return (
			<div className="mx-auto w-full max-w-5xl px-6 py-6 md:py-10" aria-busy>
				<Skeleton className="h-64 rounded-xl" />
			</div>
		);
	}
	if (branding.isError) {
		return (
			<div role="alert" className="flex items-center gap-3 px-6 py-6 text-sm text-muted-foreground md:py-10">
				Couldn't load branding.
				<Button variant="outline" size="sm" onClick={() => void branding.refetch()}>
					Try again
				</Button>
			</div>
		);
	}
	// keyed so switching workspace starts from its own branding
	return <BrandingForm key={activeWorkspace.id} saved={branding.data} />;
}

function BrandingForm({ saved }: { saved: Branding }) {
	const { activeWorkspace } = useSession();
	const canEdit = useCan()("workspace.edit");
	const saveBranding = useSaveBranding(activeWorkspace.id);
	const [draft, setDraft] = useState(saved);
	// remounting the colour field resets its typed text on discard
	const [colorFieldKey, setColorFieldKey] = useState(0);
	const isDirty = draft.logo?.id !== saved.logo?.id || draft.color !== saved.color;

	function handleSave() {
		saveBranding.mutate(draft, {
			onSuccess: () => toast.success("Branding saved"),
			onError: (e) =>
				toast.error(isApiError(e) ? e.message : "Couldn't save the branding. Please try again."),
		});
	}

	function handleDiscard() {
		setDraft(saved);
		setColorFieldKey((k) => k + 1);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto grid w-full max-w-5xl gap-10 px-6 py-6 md:py-10 lg:grid-cols-[1fr_20rem]">
				{/* disables every control inside */}
				<fieldset className="min-w-0" disabled={!canEdit || saveBranding.isPending}>
					{!canEdit && (
						<p className="pb-6 text-sm text-muted-foreground">
							Only workspace owners and admins can change the branding.
						</p>
					)}
					<SettingsSection
						title="Logo"
						description="Shown at the top of your public certificate pages."
					>
						<LogoField logo={draft.logo} onChange={(logo) => setDraft((d) => ({ ...d, logo }))} />
					</SettingsSection>
					<SettingsSection
						title="Brand Color"
						description="Used for the main button on your public certificate pages, and behind your initial if you have no logo."
					>
						<BrandColorField
							key={colorFieldKey}
							value={draft.color}
							onChange={(color) => setDraft((d) => ({ ...d, color }))}
						/>
					</SettingsSection>
					<div className="flex gap-2 pt-2">
						<Button disabled={!isDirty} onClick={handleSave}>
							Save
						</Button>
						<Button variant="ghost" disabled={!isDirty} onClick={handleDiscard}>
							Discard changes
						</Button>
					</div>
				</fieldset>
				<div className="lg:sticky lg:top-10 lg:self-start lg:pt-8">
					<BrandingPreview issuerName={activeWorkspace.name} logo={draft.logo} color={draft.color} />
				</div>
			</div>
		</div>
	);
}
