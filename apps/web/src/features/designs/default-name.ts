import type { DesignListParams } from "@/features/designs/list-search";

const DEFAULT_NAME_PREFIX = "Design #";
const DEFAULT_NAME_PATTERN = /^Design #(\d+)$/;

/** Designs whose name could be a default name, used to pick the next number. */
export const DEFAULT_NAME_SEARCH_PARAMS: DesignListParams = {
	limit: 100,
	offset: 0,
	sort: "-createdAt",
	search: DEFAULT_NAME_PREFIX,
};

/** `Design #N`, one past the highest `Design #N` already taken. */
export function nextDefaultDesignName(names: readonly string[]): string {
	const highest = names.reduce((max, name) => {
		const match = DEFAULT_NAME_PATTERN.exec(name.trim());
		return match ? Math.max(max, Number(match[1])) : max;
	}, 0);
	return `${DEFAULT_NAME_PREFIX}${highest + 1}`;
}
