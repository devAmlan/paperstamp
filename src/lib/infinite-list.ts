import { z } from "zod";

/** the API's `pagination` field */
export const paginationSchema = z.object({ limit: z.number(), offset: z.number(), total: z.number() });

type Page<T> = { data: T[]; pagination: z.infer<typeof paginationSchema> };

/** offset of the page after this one, if there is one */
export function nextOffset({ pagination: { limit, offset, total } }: Page<unknown>): number | undefined {
	return offset + limit < total ? offset + limit : undefined;
}

/** Every loaded item once: an item can be on two pages if the list changed between loading them. */
export function flattenPages<T extends { id: string }>({ pages }: { pages: Page<T>[] }): T[] {
	return [...new Map(pages.flatMap((page) => page.data).map((item) => [item.id, item])).values()];
}
