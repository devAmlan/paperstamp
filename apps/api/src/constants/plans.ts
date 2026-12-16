import type { WorkspacePlan } from "@/repositories/workspace";

/**
 * Certificates a workspace may issue per calendar year (UTC), by plan. `null` = no limit.
 * Only the starter limit is specified so far; pro/business are uncapped until pricing is decided.
 */
export const PLAN_CERTIFICATE_LIMITS: Record<WorkspacePlan, number | null> = {
	starter: 250,
	pro: null,
	business: null,
};
