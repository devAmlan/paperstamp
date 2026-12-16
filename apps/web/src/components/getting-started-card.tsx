import { useQuery } from "@tanstack/react-query";
import { CircleCheckIcon, CircleIcon, RocketIcon } from "lucide-react";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceOnboardingQueryOptions } from "@/lib/workspace";
import { cn } from "@/lib/utils";

type GettingStartedCardProps = { workspaceId: string };

/** Sidebar "Getting Started" progress; opens the checklist of onboarding steps. */
export function GettingStartedCard({ workspaceId }: GettingStartedCardProps) {
	const onboarding = useQuery(workspaceOnboardingQueryOptions(workspaceId));

	return (
		<Popover>
			<PopoverTrigger
				render={
					<button
						type="button"
						className="flex items-center justify-between rounded-lg border p-3 text-sm transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
					/>
				}
			>
				<span className="flex items-center gap-2">
					<RocketIcon className="size-4" /> Getting Started
				</span>
				{onboarding.isPending ? (
					<Skeleton className="h-4 w-8" />
				) : (
					<span>{onboarding.data ? `${onboarding.data.percentComplete}%` : "–"}</span>
				)}
			</PopoverTrigger>
			<PopoverContent side="right" align="end" sideOffset={8} className="w-72 gap-3 p-4">
				<PopoverTitle>Getting Started</PopoverTitle>
				{onboarding.isError && (
					<p className="text-muted-foreground">Couldn't load your progress. Try again later.</p>
				)}
				{onboarding.data && (
					<ul className="flex flex-col gap-2">
						{onboarding.data.steps.map((step) => (
							<li
								key={step.id}
								className={cn("flex items-center gap-2", step.isDone && "text-muted-foreground")}
							>
								{step.isDone ? (
									<CircleCheckIcon className="size-4 text-primary" aria-label="Done" />
								) : (
									<CircleIcon className="size-4" aria-label="Not done" />
								)}
								<span className={cn(step.isDone && "line-through")}>{step.label}</span>
							</li>
						))}
					</ul>
				)}
			</PopoverContent>
		</Popover>
	);
}
