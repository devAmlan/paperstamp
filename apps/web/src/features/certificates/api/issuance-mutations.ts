import { useMutation, useQueryClient } from "@tanstack/react-query";
import { issuanceKeys } from "@/features/certificates/api/issuance-queries";
import {
	createdRowsSchema,
	issuanceColumnSchema,
	issuanceRowSchema,
	issuanceSchema,
	issueResultSchema,
} from "@/features/certificates/schemas";
import type { ParsedSpreadsheet } from "@/features/certificates/spreadsheet/parse-spreadsheet";
import { apiFetch } from "@/lib/api-client";

const path = (id: string) => `/v1/issuances/${encodeURIComponent(id)}`;

export function useStartIssuance(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (body: { certificateTemplateId: string; method: "manual" | "spreadsheet"; hasConsent: true }) =>
			apiFetch("/v1/issuances", { method: "POST", body, schema: issuanceSchema }),
		onSuccess: (issuance) => queryClient.setQueryData(issuanceKeys.detail(workspaceId, issuance.id), issuance),
	});
}

function importSpreadsheet(id: string, data: ParsedSpreadsheet) {
	return apiFetch(`${path(id)}/import`, { method: "POST", body: data, schema: issuanceSchema });
}

/**
 * Starts a spreadsheet issuance: creates the draft and imports the parsed file into it. If the
 * import fails, the empty draft is discarded so it doesn't linger.
 */
export function useStartSpreadsheetIssuance(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async ({ certificateTemplateId, data }: { certificateTemplateId: string; data: ParsedSpreadsheet }) => {
			const draft = await apiFetch("/v1/issuances", {
				method: "POST",
				body: { certificateTemplateId, method: "spreadsheet", hasConsent: true },
				schema: issuanceSchema,
			});
			try {
				return await importSpreadsheet(draft.id, data);
			} catch (error) {
				await apiFetch(path(draft.id), { method: "DELETE" }).catch(() => undefined);
				throw error;
			}
		},
		onSuccess: (issuance) => queryClient.setQueryData(issuanceKeys.detail(workspaceId, issuance.id), issuance),
	});
}

/**
 * Mutations on one draft. Each refreshes the issuance (columns, counts) and its rows, since a
 * change to one row or column can change other rows' validation (e.g. duplicate emails).
 */
export function useIssuanceMutations(workspaceId: string, id: string) {
	const queryClient = useQueryClient();
	const refresh = () =>
		Promise.all([
			queryClient.invalidateQueries({ queryKey: issuanceKeys.detail(workspaceId, id), exact: true }),
			queryClient.invalidateQueries({ queryKey: issuanceKeys.rows(workspaceId, id) }),
		]);

	return {
		addRows: useMutation({
			mutationFn: (rows: { values: Record<string, string> }[]) =>
				apiFetch(`${path(id)}/rows`, { method: "POST", body: { rows }, schema: createdRowsSchema }),
			onSuccess: refresh,
		}),
		updateRow: useMutation({
			mutationFn: ({ rowId, values }: { rowId: string; values: Record<string, string> }) =>
				apiFetch(`${path(id)}/rows/${encodeURIComponent(rowId)}`, {
					method: "PATCH",
					body: { values },
					schema: issuanceRowSchema,
				}),
			onSuccess: refresh,
		}),
		deleteRow: useMutation({
			mutationFn: (rowId: string) => apiFetch(`${path(id)}/rows/${encodeURIComponent(rowId)}`, { method: "DELETE" }),
			onSuccess: refresh,
		}),
		addColumn: useMutation({
			mutationFn: (body: { title: string; attribute: string | null }) =>
				apiFetch(`${path(id)}/columns`, { method: "POST", body, schema: issuanceColumnSchema }),
			onSuccess: refresh,
		}),
		updateColumn: useMutation({
			mutationFn: ({ columnId, ...body }: { columnId: string; title?: string; attribute?: string | null }) =>
				apiFetch(`${path(id)}/columns/${encodeURIComponent(columnId)}`, {
					method: "PATCH",
					body,
					schema: issuanceColumnSchema,
				}),
			onSuccess: refresh,
		}),
		deleteColumn: useMutation({
			mutationFn: (columnId: string) =>
				apiFetch(`${path(id)}/columns/${encodeURIComponent(columnId)}`, { method: "DELETE" }),
			onSuccess: refresh,
		}),
		importSpreadsheet: useMutation({
			mutationFn: (data: ParsedSpreadsheet) => importSpreadsheet(id, data),
			onSuccess: refresh,
		}),
		discard: useMutation({
			mutationFn: () => apiFetch(path(id), { method: "DELETE" }),
			onSuccess: () => queryClient.removeQueries({ queryKey: issuanceKeys.detail(workspaceId, id) }),
		}),
		issue: useMutation({
			mutationFn: ({ key, ...body }: { key: string; issueDate: string; expirationDate: string | null }) =>
				apiFetch(`${path(id)}/issue`, {
					method: "POST",
					body: { ...body, sendEmail: false },
					headers: { "Idempotency-Key": key },
					schema: issueResultSchema,
				}),
			onSuccess: refresh,
		}),
	};
}
