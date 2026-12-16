import type { Context } from "hono";
import { can } from "@/libs/rbac";
import type { HonoEnv } from "@/libs/types/hono-types";
import type { DesignViewer } from "@/repositories/design";

/** The caller as a design viewer: workspace scope plus whose designs their role sees. */
export function designViewer(c: Context<HonoEnv>): DesignViewer {
	const workspace = c.get("workspace");
	return {
		workspaceId: workspace.id,
		userId: c.get("user").id,
		canViewOthers: can(workspace.role, "design", "viewOthers"),
	};
}
