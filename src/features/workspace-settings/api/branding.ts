import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { assetSchema, toUpload, type Upload } from "@/features/design-editor";
import { DEFAULT_BRAND_COLOR } from "@/features/workspace-settings/brand-colors";
import { apiFetch } from "@/lib/api-client";
import { workspaceKeys } from "@/lib/workspace";

export type Branding = { logo: Upload | null; color: string };

const brandingSchema = z
	.object({ logo: assetSchema.nullable(), brandColor: z.string().nullable() })
	.transform(
		({ logo, brandColor }): Branding => ({
			logo: logo && toUpload(logo),
			color: brandColor ?? DEFAULT_BRAND_COLOR,
		}),
	);

/** The active workspace's logo and brand color. */
export function brandingQueryOptions(workspaceId: string) {
	return queryOptions({
		queryKey: [...workspaceKeys.all, "branding", workspaceId] as const,
		queryFn: () => apiFetch("/v1/workspace/branding", { schema: brandingSchema }),
		staleTime: 60_000,
	});
}

export function useSaveBranding(workspaceId: string) {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ logo, color }: Branding) =>
			apiFetch("/v1/workspace/branding", {
				method: "PUT",
				body: { logoAssetId: logo?.id ?? null, brandColor: color },
				schema: brandingSchema,
			}),
		onSuccess: (branding) => queryClient.setQueryData(brandingQueryOptions(workspaceId).queryKey, branding),
	});
}
