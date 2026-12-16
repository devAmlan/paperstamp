import { Link, useRouter } from "@tanstack/react-router";
import { ArrowLeftIcon, FileQuestionIcon, LayoutDashboardIcon } from "lucide-react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { Button } from "@/components/ui/button";

/** Full-page 404 shown when no frontend route matches the URL. */
export function NotFound() {
	const router = useRouter();

	return (
		<main className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden p-6 text-center">
			<span
				aria-hidden
				className="pointer-events-none absolute select-none font-semibold text-[12rem] text-primary/5 leading-none tracking-tighter sm:text-[18rem]"
			>
				404
			</span>

			<div className="relative flex flex-col items-center gap-6">
				<EmptyIllustration icon={FileQuestionIcon} />

				<div className="flex max-w-sm flex-col gap-2">
					<p className="font-medium text-primary text-sm">Error 404</p>
					<h1 className="font-semibold text-2xl tracking-tight">Page not found</h1>
					<p className="text-muted-foreground text-sm">
						The page you're looking for doesn't exist or may have been moved. Check the URL, or head back
						to somewhere familiar.
					</p>
				</div>

				<div className="flex flex-wrap items-center justify-center gap-2">
					<Button variant="outline" onClick={() => router.history.back()}>
						<ArrowLeftIcon /> Go back
					</Button>
					<Button nativeButton={false} render={<Link to="/dashboard" />}>
						<LayoutDashboardIcon /> Take me to dashboard
					</Button>
				</div>
			</div>
		</main>
	);
}
