import { z } from "zod";

export const ONBOARDING_STEPS = ["workspace", "branding", "support-email", "next-steps"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export const onboardingSearchSchema = z.object({
	step: z.enum(ONBOARDING_STEPS).optional().catch(undefined),
});

export const workspaceNameStepSchema = z.object({
	name: z.string().trim().min(1, "Workspace name is required").max(100, "Workspace name is too long"),
});
export type WorkspaceNameStepValues = z.infer<typeof workspaceNameStepSchema>;

export const supportEmailStepSchema = z.object({
	supportEmail: z.union([z.literal(""), z.email("Enter a valid email address")]),
});
export type SupportEmailStepValues = z.infer<typeof supportEmailStepSchema>;

/**
 * Sign-up names the first workspace "<user name>'s work". Treat that as unset so onboarding
 * asks for a real name instead of pre-filling the placeholder.
 */
export function isGeneratedWorkspaceName(workspaceName: string, userName: string): boolean {
	return workspaceName.trim().toLowerCase() === `${userName.trim()}'s work`.toLowerCase();
}
