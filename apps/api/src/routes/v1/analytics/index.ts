import { OpenAPIHono } from "@hono/zod-openapi";
import { handleZodError } from "@/libs/errors/main-util";
import type { HonoEnv } from "@/libs/types/hono-types";
import { authMiddleware } from "@/middlewares/auth";
import { cacheStatusMiddleware } from "@/middlewares/cache-status";
import { activeWorkspaceMiddleware } from "@/middlewares/workspace";
import { registerGetAnalyticsOverview } from "./get-overview";

/** What happens to the active workspace's certificates after issuing (`/v1/analytics`). */
export const analyticsApi = new OpenAPIHono<HonoEnv>({ defaultHook: handleZodError });

analyticsApi.use(authMiddleware);
analyticsApi.use(activeWorkspaceMiddleware);
analyticsApi.use(cacheStatusMiddleware);

registerGetAnalyticsOverview(analyticsApi);
