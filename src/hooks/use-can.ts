import { useSession } from "@/hooks/use-session";
import { hasPermission, type Permission } from "@/lib/permissions";

/**
 * What the signed-in person may do in the active workspace, e.g. `can("certificate.approve")`.
 * Use this to show or hide actions instead of comparing role names; the API enforces the same rules.
 */
export function useCan(): (permission: Permission) => boolean {
	const { permissions } = useSession();
	return (permission) => hasPermission(permissions, permission);
}
