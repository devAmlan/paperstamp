export const PAGE_SIZES = [10, 25, 50, 100] as const;
export type PageSize = (typeof PAGE_SIZES)[number];

export function isPageSize(value: unknown): value is PageSize {
	return PAGE_SIZES.some((size) => size === value);
}

/** rows per page when the URL doesn't pick a size */
export const DEFAULT_PAGE_SIZE: PageSize = 10;
