import { infiniteQueryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { Upload } from "@/features/design-editor/editor-store";
import { apiFetch, apiUrl } from "@/lib/api-client";
import { flattenPages, nextOffset, paginationSchema } from "@/lib/infinite-list";

/** how designs reference an uploaded image */
const ASSET_ID_PREFIX = "asset:";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const assetSchema = z.object({
	id: z.string(),
	assetId: z.string(),
	name: z.string(),
	contentType: z.enum(["image/png", "image/jpeg", "image/svg+xml"]),
	sizeBytes: z.number().int(),
	width: z.number().int(),
	height: z.number().int(),
	uploadedById: z.string().nullable().default(null),
	createdAt: z.iso.datetime(),
});
type Asset = z.infer<typeof assetSchema>;

const assetListSchema = z.object({ data: z.array(assetSchema), pagination: paginationSchema });

/** Uploads are per workspace. */
export const assetKeys = {
	list: (workspaceId: string) => ["assets", "list", workspaceId] as const,
};

const UPLOADS_PAGE_SIZE = 24;

/** the upload's id in the API, from its design reference (`asset:<uuid>`) */
function uploadUuid(assetId: string): string | undefined {
	if (!assetId.startsWith(ASSET_ID_PREFIX)) return undefined;
	const id = assetId.slice(ASSET_ID_PREFIX.length);
	return UUID.test(id) ? id : undefined;
}

/** URL of an uploaded image (`asset:<uuid>`), served to members of its workspace; `undefined` otherwise. */
export function assetFileUrl(assetId: string): string | undefined {
	const id = uploadUuid(assetId);
	return id === undefined ? undefined : apiUrl(`/v1/assets/${id}/file`);
}

/** an uploaded image as the editor places it */
export function toUpload(asset: Asset): Upload {
	return {
		id: asset.assetId,
		name: asset.name,
		url: assetFileUrl(asset.assetId) ?? "",
		width: asset.width,
		height: asset.height,
		uploadedById: asset.uploadedById,
	};
}

/** The workspace's uploaded images, newest first, a page at a time. */
export function uploadListQueryOptions(workspaceId: string) {
	return infiniteQueryOptions({
		queryKey: assetKeys.list(workspaceId),
		queryFn: async ({ pageParam }) => {
			const page = await apiFetch(`/v1/assets?limit=${UPLOADS_PAGE_SIZE}&offset=${pageParam}`, {
				schema: assetListSchema,
			});
			return { ...page, data: page.data.map(toUpload) };
		},
		initialPageParam: 0,
		getNextPageParam: nextOffset,
		select: flattenPages,
		staleTime: 60_000,
	});
}

/** Uploads an image to the workspace (the server checks its type and size again). */
export function useUploadImage(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (file: File) => {
			const form = new FormData();
			form.append("file", file);
			return toUpload(await apiFetch("/v1/assets", { method: "POST", body: form, schema: assetSchema }));
		},
		onSuccess: () => queryClient.invalidateQueries({ queryKey: assetKeys.list(workspaceId) }),
	});
}

type DeleteUpload = {
	id: string;
	/** also delete the stored file, unless something other than `designId` still uses it */
	isPermanent?: boolean;
	designId?: string;
};

/**
 * Removes an upload from the workspace's list. Designs and certificates that already use it keep
 * showing it (the server keeps the file).
 */
export function useDeleteUpload(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (upload: DeleteUpload) => {
			const id = uploadUuid(upload.id);
			if (id === undefined) throw new Error("Not an uploaded image");
			const params = new URLSearchParams({
				...(upload.isPermanent && { permanent: "true" }),
				...(upload.designId && { designId: upload.designId }),
			});
			await apiFetch(`/v1/assets/${id}?${params}`, { method: "DELETE" });
		},
		onSuccess: (_result, upload) => {
			queryClient.setQueryData(
				uploadListQueryOptions(workspaceId).queryKey,
				(list) =>
					list && {
						...list,
						pages: list.pages.map((page) => ({ ...page, data: page.data.filter((u) => u.id !== upload.id) })),
					},
			);
			return queryClient.invalidateQueries({ queryKey: assetKeys.list(workspaceId) });
		},
	});
}
