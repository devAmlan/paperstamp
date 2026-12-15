import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";

const fontListSchema = z.object({
	data: z.array(z.object({ id: z.string(), name: z.string(), weights: z.array(z.number().int()) })),
});

/** Every Google font text can use. */
export const googleFontsQueryOptions = queryOptions({
	queryKey: ["google-fonts"],
	queryFn: async () => (await apiFetch("/v1/public/fonts", { schema: fontListSchema })).data,
	staleTime: Number.POSITIVE_INFINITY,
});
