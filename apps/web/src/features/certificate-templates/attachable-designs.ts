import type { DesignListParams } from "@/features/designs";

/** the first 100 designs, newest first: enough for the picker until it gets its own search */
export const ATTACHABLE_DESIGNS_PARAMS: DesignListParams = { limit: 100, offset: 0, sort: "-createdAt" };
