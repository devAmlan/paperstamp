import { z } from "zod";

export const workspaceNameSchema = z.object({
	name: z.string().trim().min(1, "Workspace name is required").max(100, "Workspace name is too long"),
});

export type WorkspaceNameValues = z.infer<typeof workspaceNameSchema>;
