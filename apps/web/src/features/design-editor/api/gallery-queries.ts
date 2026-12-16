import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import {
	galleryCategoryListSchema,
	galleryTemplateListSchema,
	galleryTemplateSchema,
} from "@/features/design-editor/schemas";
import { apiFetch } from "@/lib/api-client";
import { flattenPages, nextOffset } from "@/lib/infinite-list";
import type { Orientation } from "@paperstamp/shared/design-document";

/** gallery content only changes when the backend seed runs */
const GALLERY_STALE_TIME = 10 * 60 * 1000;
const GALLERY_PAGE_SIZE = 12;

export type GalleryFilters = { category?: string; orientation?: Orientation };

/** Gallery content is global, so keys have no workspace id. */
export const galleryKeys = {
	all: ["gallery"] as const,
	categories: () => [...galleryKeys.all, "categories"] as const,
	templates: (filters: GalleryFilters) => [...galleryKeys.all, "templates", filters] as const,
	template: (id: string) => [...galleryKeys.all, "template", id] as const,
};

export const galleryCategoriesQueryOptions = queryOptions({
	queryKey: galleryKeys.categories(),
	queryFn: () => apiFetch("/v1/gallery/categories", { schema: galleryCategoryListSchema }),
	staleTime: GALLERY_STALE_TIME,
});

/** Gallery templates in display order, a page at a time. */
export function galleryTemplatesQueryOptions(filters: GalleryFilters) {
	return infiniteQueryOptions({
		queryKey: galleryKeys.templates(filters),
		queryFn: ({ pageParam }) => {
			const params = new URLSearchParams({
				...(filters.category && { category: filters.category }),
				...(filters.orientation && { orientation: filters.orientation }),
				limit: String(GALLERY_PAGE_SIZE),
				offset: String(pageParam),
			});
			return apiFetch(`/v1/gallery/templates?${params}`, { schema: galleryTemplateListSchema });
		},
		initialPageParam: 0,
		getNextPageParam: nextOffset,
		select: flattenPages,
		staleTime: GALLERY_STALE_TIME,
	});
}

export function galleryTemplateQueryOptions(id: string) {
	return queryOptions({
		queryKey: galleryKeys.template(id),
		queryFn: () =>
			apiFetch(`/v1/gallery/templates/${encodeURIComponent(id)}`, { schema: galleryTemplateSchema }),
		staleTime: GALLERY_STALE_TIME,
	});
}
