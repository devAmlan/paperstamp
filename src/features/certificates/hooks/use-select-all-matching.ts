import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { certificateListQueryOptions } from "@/features/certificates/api/certificate-queries";
import type { CertificateListParams } from "@/features/certificates/list-search";
import { toIssuedCertificate } from "@/features/certificates/to-issued-certificate";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import type { IssuedCertificate } from "@/lib/certificate-types";
import { toast } from "@/lib/toast";

/** the bulk endpoints take at most this many ids */
export const MAX_BULK_SELECTION = 1000;
/** the list API's largest page */
const FETCH_PAGE_SIZE = 100;

/** the filters and sort, without paging: what "all matching" means */
function filterKey(params: CertificateListParams): string {
	return JSON.stringify({ ...params, limit: 0, offset: 0 });
}

/**
 * "Select all N certificates" across pages: loads every certificate matching the list's filters
 * (up to {@link MAX_BULK_SELECTION}). The selection drops itself when the filters change.
 */
export function useSelectAllMatching(params: CertificateListParams | undefined) {
	const { activeWorkspace } = useSession();
	const queryClient = useQueryClient();
	const [selection, setSelection] = useState<{ key: string; certificates: IssuedCertificate[] } | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const key = params ? filterKey(params) : null;
	const certificates = selection && selection.key === key ? selection.certificates : null;

	async function selectAll(total: number) {
		if (!params || !key) return;
		setIsLoading(true);
		try {
			const count = Math.min(total, MAX_BULK_SELECTION);
			const offsets = Array.from({ length: Math.ceil(count / FETCH_PAGE_SIZE) }, (_, i) => i * FETCH_PAGE_SIZE);
			const pages = await Promise.all(
				offsets.map((offset) =>
					queryClient.fetchQuery(
						certificateListQueryOptions(activeWorkspace.id, { ...params, limit: FETCH_PAGE_SIZE, offset }),
					),
				),
			);
			setSelection({
				key,
				// drafts aren't certificates yet, so bulk actions skip them
				certificates: pages
					.flatMap((page) => page.data.map(toIssuedCertificate))
					.filter((c) => c.issuanceId === undefined)
					.slice(0, count),
			});
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't select all certificates. Please try again.");
		} finally {
			setIsLoading(false);
		}
	}

	return { certificates, isLoading, selectAll, clear: () => setSelection(null) };
}
