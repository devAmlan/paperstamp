import type { UseInfiniteQueryResult } from "@tanstack/react-query";
import { LoaderCircleIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

type LoadMoreProps = {
	query: Pick<UseInfiniteQueryResult, "hasNextPage" | "isFetching" | "isFetchNextPageError" | "fetchNextPage">;
};

/** Goes at the end of an infinite list: loads the next page when scrolled into view. */
export function LoadMore({ query }: LoadMoreProps) {
	const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = query;
	const ref = useRef<HTMLDivElement>(null);

	// observes again after every page, so a page too short to scroll is followed by the next one
	useEffect(() => {
		if (!ref.current || !hasNextPage || isFetching || isFetchNextPageError) return;
		const observer = new IntersectionObserver((entries) => {
			if (entries.some((entry) => entry.isIntersecting)) void fetchNextPage();
		});
		observer.observe(ref.current);
		return () => observer.disconnect();
	}, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

	if (!hasNextPage) return null;
	return (
		<div ref={ref} className="flex min-h-12 items-center justify-center p-2 text-sm text-muted-foreground">
			{isFetchNextPageError && !isFetching ? (
				<div role="alert" className="flex flex-col items-center gap-2 text-center">
					Couldn't load more.
					<Button variant="outline" size="sm" onClick={() => void fetchNextPage()}>
						Try again
					</Button>
				</div>
			) : (
				<LoaderCircleIcon role="status" aria-label="Loading more" className="size-5 animate-spin" />
			)}
		</div>
	);
}
