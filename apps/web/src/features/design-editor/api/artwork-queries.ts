import { queryOptions } from "@tanstack/react-query";
import { artworkColors, rememberArtwork } from "@/features/design-editor/element-catalog";
import { recolorableAssetUrl } from "@/lib/assets";

/** The colours in an image that can be changed (lower-case `#rrggbb`); none for uploads. */
export function artworkColorsQueryOptions(uploadId: string) {
	return queryOptions({
		queryKey: ["artwork-colors", uploadId],
		queryFn: async () => {
			const url = recolorableAssetUrl(uploadId);
			// the Elements panel's own artwork is already here
			if (url === undefined || artworkColors(uploadId).length > 0) return artworkColors(uploadId);
			// not the copy the browser kept for showing it as an image: that one can't be read
			const res = await fetch(url, { cache: "no-store" });
			if (!res.ok) throw new Error("Couldn't load the artwork");
			rememberArtwork(uploadId, await res.text());
			return artworkColors(uploadId);
		},
		staleTime: Number.POSITIVE_INFINITY,
		gcTime: Number.POSITIVE_INFINITY,
	});
}
