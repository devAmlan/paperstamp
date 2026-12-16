import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { BrandingStep } from "@/features/onboarding/components/branding-step";
import { NextSteps } from "@/features/onboarding/components/next-steps";
import { OnboardingLayout } from "@/features/onboarding/components/onboarding-layout";
import { SupportEmailStep } from "@/features/onboarding/components/support-email-step";
import { WorkspaceNameStep } from "@/features/onboarding/components/workspace-name-step";
import {
	isGeneratedWorkspaceName,
	type OnboardingStep,
	onboardingSearchSchema,
} from "@/features/onboarding/schemas";
import { useSession } from "@/hooks/use-session";
import { requireSession } from "@/lib/route-guards";
import { hasPermission } from "@/lib/permissions";
import { getActiveWorkspace, sessionQueryOptions, type Workspace } from "@/lib/session";
import { workspaceOnboardingQueryOptions } from "@/lib/workspace";

export const Route = createFileRoute("/onboarding")({
	validateSearch: onboardingSearchSchema,
	beforeLoad: async ({ context: { queryClient }, location }) => {
		await requireSession({ queryClient, currentPath: location.href });
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		// onboarding sets up the workspace, so only people who can edit it see it
		if (!session || !workspace || !hasPermission(session.permissions, "workspace.edit")) {
			throw redirect({ to: "/dashboard" });
		}
		return { workspaceId: workspace.id };
	},
	loader: async ({ context: { queryClient, workspaceId } }) => {
		// prefetch only: a failed request shows the checklist's inline error
		await queryClient.prefetchQuery(workspaceOnboardingQueryOptions(workspaceId));
	},
	component: OnboardingPage,
});

const STEP_COPY: Record<OnboardingStep, { title: string; description: string }> = {
	workspace: {
		title: "Name your workspace",
		description: "Your workspace holds your designs, certificate templates and recipients.",
	},
	branding: {
		title: "Add your branding",
		description: "Your logo and color appear on the public page where recipients view their certificates.",
	},
	"support-email": {
		title: "Where can recipients reach you?",
		description: "Add a support email that's shown alongside the certificates you issue.",
	},
	"next-steps": {
		title: "You're all set",
		description: "Here's how to issue your first certificate. You can pick these up anytime.",
	},
};

function OnboardingPage() {
	const { step = "workspace" } = Route.useSearch();
	const navigate = Route.useNavigate();
	const { user, activeWorkspace } = useSession();
	const goTo = (next: OnboardingStep) => void navigate({ search: { step: next } });

	return (
		<OnboardingLayout
			step={step}
			{...STEP_COPY[step]}
			headerAction={
				step !== "next-steps" && (
					<Button variant="link" className="px-0" nativeButton={false} render={<Link to="/dashboard" />}>
						Skip for now
					</Button>
				)
			}
		>
			<OnboardingStepContent
				step={step}
				onStepChange={goTo}
				userName={user.name}
				userEmail={user.email}
				workspace={activeWorkspace}
			/>
		</OnboardingLayout>
	);
}

type OnboardingStepContentProps = {
	step: OnboardingStep;
	onStepChange: (step: OnboardingStep) => void;
	userName: string;
	userEmail: string;
	workspace: Workspace;
};

function OnboardingStepContent({
	step,
	onStepChange,
	userName,
	userEmail,
	workspace,
}: OnboardingStepContentProps) {
	switch (step) {
		case "workspace":
			return (
				<WorkspaceNameStep
					currentName={workspace.name}
					defaultName={isGeneratedWorkspaceName(workspace.name, userName) ? "" : workspace.name}
					onDone={() => onStepChange("branding")}
				/>
			);
		case "branding":
			return (
				<BrandingStep
					workspaceId={workspace.id}
					onBack={() => onStepChange("workspace")}
					onDone={() => onStepChange("support-email")}
				/>
			);
		case "support-email":
			return (
				<SupportEmailStep
					currentEmail={workspace.supportEmail}
					userEmail={userEmail}
					onBack={() => onStepChange("branding")}
					onDone={() => onStepChange("next-steps")}
				/>
			);
		case "next-steps":
			return <NextSteps workspaceId={workspace.id} />;
		default: {
			const unreachable: never = step;
			return unreachable;
		}
	}
}
