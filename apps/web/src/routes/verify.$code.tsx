import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
	VerifyCertificate,
	VerifyCertificateError,
	VerifyCertificateNotFound,
	VerifyCertificatePending,
} from "@/features/verify/components/verify-certificate";
import { publicCertificateQueryOptions } from "@/features/verify/public-certificate";
import { isApiError } from "@/lib/api-client";

/** Public (no sign-in): the target of every certificate's QR code and verification link. */
export const Route = createFileRoute("/verify/$code")({
	component: VerifyPage,
});

function VerifyPage() {
	const { code } = Route.useParams();
	const certificate = useQuery(publicCertificateQueryOptions(code));

	if (certificate.isPending) return <VerifyCertificatePending />;
	if (certificate.isError) {
		// a malformed code is a 400; to the visitor both mean "no such certificate"
		return isApiError(certificate.error, 404) || isApiError(certificate.error, 400) ? (
			<VerifyCertificateNotFound code={code} />
		) : (
			<VerifyCertificateError onRetry={() => void certificate.refetch()} />
		);
	}
	return <VerifyCertificate certificate={certificate.data} />;
}
