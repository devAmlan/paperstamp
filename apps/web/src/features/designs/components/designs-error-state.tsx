import { RotateCwIcon, TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isServerUnreachable } from "@/lib/api-client";

type DesignsErrorStateProps = { error: unknown; onRetry: () => void };

export function DesignsErrorState({ error, onRetry }: DesignsErrorStateProps) {
	return (
		<div role="alert" className="flex flex-col items-center gap-4 px-6 py-24 text-center">
			<TriangleAlertIcon className="size-10 text-muted-foreground" aria-hidden />
			<div className="flex max-w-sm flex-col gap-1">
				<h2 className="text-lg font-medium">Couldn't load your designs</h2>
				<p className="text-sm text-muted-foreground">
					{isServerUnreachable(error)
						? "Can't reach the server. Check your connection and try again."
						: "Something went wrong. Try again, and contact support if it keeps happening."}
				</p>
			</div>
			<Button variant="outline" onClick={onRetry}>
				<RotateCwIcon /> Try again
			</Button>
		</div>
	);
}
