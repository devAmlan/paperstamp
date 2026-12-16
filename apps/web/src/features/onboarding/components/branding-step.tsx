import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BrandingStepForm } from "@/features/onboarding/components/branding-step-form";
import { brandingQueryOptions } from "@/features/workspace-settings";

type BrandingStepProps = {
	workspaceId: string;
	onBack: () => void;
	onDone: () => void;
};

export function BrandingStep({ workspaceId, onBack, onDone }: BrandingStepProps) {
	const branding = useQuery(brandingQueryOptions(workspaceId));

	if (branding.isPending) {
		return <Skeleton className="h-80 rounded-xl" aria-busy />;
	}
	if (branding.isError) {
		return (
			<div className="flex flex-col gap-6">
				<div role="alert" className="flex items-center gap-3 text-sm text-muted-foreground">
					Couldn't load your branding.
					<Button variant="outline" size="sm" onClick={() => void branding.refetch()}>
						Try again
					</Button>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" size="lg" onClick={onBack}>
						Back
					</Button>
					<Button size="lg" className="flex-1" onClick={onDone}>
						Continue without branding
					</Button>
				</div>
			</div>
		);
	}
	return (
		<BrandingStepForm workspaceId={workspaceId} saved={branding.data} onBack={onBack} onDone={onDone} />
	);
}
