import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { recipientListQueryOptions } from "@/features/recipients/api/recipient-queries";
import type { RecipientListParams } from "@/features/recipients/list-search";
import type { Recipient } from "@/features/recipients/schemas";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { toast } from "@/lib/toast";

/** the bulk delete endpoint takes at most this many ids */
export const MAX_RECIPIENT_SELECTION = 1000;
/** the list API's largest page */
const FETCH_PAGE_SIZE = 100;

/** the filters and sort, without paging: what "all matching" means */
function filterKey(params: RecipientListParams): string {
	return JSON.stringify({ ...params, limit: 0, offset: 0 });
}

/**
 * "Select all N recipients" across pages: loads every recipient matching the list's filters (up to
 * {@link MAX_RECIPIENT_SELECTION}). The selection drops itself when the filters change.
 */
export function useSelectAllRecipients(params: RecipientListParams | undefined) {
	const { activeWorkspace } = useSession();
	const queryClient = useQueryClient();
	const [selection, setSelection] = useState<{ key: string; recipients: Recipient[] } | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const key = params ? filterKey(params) : null;
	const recipients = selection && selection.key === key ? selection.recipients : null;

	async function selectAll(total: number) {
		if (!params || !key) return;
		setIsLoading(true);
		try {
			const count = Math.min(total, MAX_RECIPIENT_SELECTION);
			const offsets = Array.from({ length: Math.ceil(count / FETCH_PAGE_SIZE) }, (_, i) => i * FETCH_PAGE_SIZE);
			const pages = await Promise.all(
				offsets.map((offset) =>
					queryClient.fetchQuery(
						recipientListQueryOptions(activeWorkspace.id, { ...params, limit: FETCH_PAGE_SIZE, offset }),
					),
				),
			);
			setSelection({ key, recipients: pages.flatMap((page) => page.data).slice(0, count) });
		} catch (e) {
			toast.error(isApiError(e) ? e.message : "Couldn't select all recipients. Please try again.");
		} finally {
			setIsLoading(false);
		}
	}

	return { recipients, isLoading, selectAll, clear: () => setSelection(null) };
}
