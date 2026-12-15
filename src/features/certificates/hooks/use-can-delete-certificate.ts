import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import type { IssuedCertificate } from "@/lib/certificate-types";

/**
 * Whether the signed-in user may delete a certificate. Owners can delete any; anyone else with the
 * delete permission (admins) only ones they issued that aren't live: draft, scheduled, waiting
 * for approval, rejected or expired. The API enforces the same rule.
 */
export function useCanDeleteCertificate(): (certificate: IssuedCertificate) => boolean {
	const { activeWorkspace, user } = useSession();
	const canDelete = useCan()("certificate.delete");
	return (certificate) => {
		if (!canDelete || certificate.issuanceId !== undefined) return false;
		if (activeWorkspace.role === "owner") return true;
		return certificate.createdById === user.id && certificate.status.state !== "issued";
	};
}
