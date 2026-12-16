import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { RotateCwIcon, ServerCrashIcon, TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isServerUnreachable } from "@/lib/api-client";

/** Route-level error screen with a retry that re-runs the failed loaders/guards. */
export function RouteError({ error, reset }: ErrorComponentProps) {
	const router = useRouter();
	const isUnreachable = isServerUnreachable(error);

	function handleRetry() {
		reset();
		void router.invalidate();
	}

	return (
		<div className="flex min-h-svh flex-col items-center justify-center gap-4 p-6 text-center">
			{isUnreachable ? (
				<ServerCrashIcon className="size-10 text-muted-foreground" aria-hidden />
			) : (
				<TriangleAlertIcon className="size-10 text-muted-foreground" aria-hidden />
			)}
			<div className="flex max-w-sm flex-col gap-1">
				<h1 className="font-medium text-lg">
					{isUnreachable ? "Can't reach the server" : "Something went wrong"}
				</h1>
				<p className="text-muted-foreground text-sm">
					{isUnreachable
						? "Check your connection and try again. If it keeps happening, the service may be down."
						: "An unexpected error occurred. Try again, and contact support if it keeps happening."}
				</p>
			</div>
			<Button onClick={handleRetry}>
				<RotateCwIcon /> Try again
			</Button>
		</div>
	);
}
