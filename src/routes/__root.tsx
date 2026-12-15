import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { NotFound } from "@/components/shared/not-found";
import { RouteError } from "@/components/shared/route-error";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
	component: () => <Outlet />,
	errorComponent: RouteError,
	notFoundComponent: NotFound,
});
