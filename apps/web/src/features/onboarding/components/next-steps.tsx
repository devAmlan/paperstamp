import { useQuery } from "@tanstack/react-query";
import { type LinkProps, Link } from "@tanstack/react-router";
import { ArrowRightIcon, CircleCheckIcon, CircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { workspaceOnboardingQueryOptions } from "@/lib/workspace";

/** Where each "Getting Started" step from the API is done in the app. */
const STEP_LINKS: Partial<Record<string, LinkProps["to"]>> = {
	create_design: "/designs/create",
	create_certificate_template: "/certificate-templates/create",
	issue_certificate: "/certificates/issuance",
};

type NextStepsProps = { workspaceId: string };

export function NextSteps({ workspaceId }: NextStepsProps) {
	const onboarding = useQuery(workspaceOnboardingQueryOptions(workspaceId));

	return (
		<div className="flex flex-col gap-6">
			{onboarding.isPending && (
				<div className="flex flex-col gap-2" aria-busy>
					<Skeleton className="h-16 rounded-lg" />
					<Skeleton className="h-16 rounded-lg" />
					<Skeleton className="h-16 rounded-lg" />
				</div>
			)}
			{onboarding.isError && (
				<div role="alert" className="flex flex-col items-start gap-3 rounded-lg border p-4 text-sm">
					<p className="text-muted-foreground">Couldn't load your checklist.</p>
					<Button variant="outline" size="sm" onClick={() => void onboarding.refetch()}>
						Try again
					</Button>
				</div>
			)}
			{onboarding.data && onboarding.data.steps.length > 0 && (
				<ol className="flex flex-col gap-2">
					{onboarding.data.steps.map((step) => {
						const to = STEP_LINKS[step.id];
						return (
							<li key={step.id} className="flex items-center gap-3 rounded-lg border p-4">
								{step.isDone ? (
									<CircleCheckIcon className="size-5 shrink-0 text-primary" aria-label="Done" />
								) : (
									<CircleIcon className="size-5 shrink-0 text-muted-foreground" aria-label="Not done" />
								)}
								<span className={cn("flex-1", step.isDone && "text-muted-foreground line-through")}>
									{step.label}
								</span>
								{to && !step.isDone && (
									<Button variant="ghost" size="sm" nativeButton={false} render={<Link to={to} />}>
										Start <ArrowRightIcon aria-hidden />
									</Button>
								)}
							</li>
						);
					})}
				</ol>
			)}
			<Button size="lg" className="h-11 w-full" nativeButton={false} render={<Link to="/dashboard" />}>
				Go to dashboard
			</Button>
		</div>
	);
}
