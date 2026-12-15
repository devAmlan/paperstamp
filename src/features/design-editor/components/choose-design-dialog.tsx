import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, RotateCwIcon } from "lucide-react";
import { motion } from "motion/react";
import { type ReactElement, useRef, useState } from "react";
import { LoadMore } from "@/components/shared/load-more";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	galleryCategoriesQueryOptions,
	galleryTemplatesQueryOptions,
} from "@/features/design-editor/api/gallery-queries";
import { GalleryTemplateCard } from "@/features/design-editor/components/gallery-template-card";

const ALL = "all";
const SKELETON_TILES = ["a", "b", "c", "d", "e"];

/** Gallery of starting points for a new design: blank, or customize a gallery template. */
export function ChooseDesignDialog({ trigger }: { trigger: ReactElement }) {
	const [category, setCategory] = useState<string>(ALL);
	const scrollRef = useRef<HTMLDivElement>(null);
	const categories = useQuery(galleryCategoriesQueryOptions);
	const templates = useInfiniteQuery(
		galleryTemplatesQueryOptions({ category: category === ALL ? undefined : category }),
	);

	return (
		<Dialog>
			<DialogTrigger render={trigger} />
			<DialogContent className="gap-0 p-0 sm:max-w-5xl">
				<motion.div
					className="flex h-[80vh] min-w-0 flex-col"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
				>
					<DialogHeader className="items-start gap-1.5 border-b px-6 py-5 pr-14 text-left">
						<DialogTitle className="text-xl">Choose a design template</DialogTitle>
					</DialogHeader>
					<div className="flex shrink-0 items-center gap-2 border-b px-6">
						<div ref={scrollRef} className="min-w-0 flex-1 overflow-x-auto">
							<Tabs value={category} onValueChange={(v) => setCategory(String(v))}>
								<TabsList variant="line" className="w-max gap-6">
									<TabsTrigger value={ALL} className="flex-none">
										All categories
									</TabsTrigger>
									{categories.data?.data.map((c) => (
										<TabsTrigger key={c.id} value={c.id} className="flex-none">
											{c.label}
										</TabsTrigger>
									))}
								</TabsList>
							</Tabs>
						</div>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Scroll categories left"
							onClick={() => scrollRef.current?.scrollBy({ left: -200, behavior: "smooth" })}
						>
							<ChevronLeftIcon />
						</Button>
						<Button
							variant="ghost"
							size="icon-sm"
							aria-label="Scroll categories right"
							onClick={() => scrollRef.current?.scrollBy({ left: 200, behavior: "smooth" })}
						>
							<ChevronRightIcon />
						</Button>
					</div>
					<div className="min-h-0 flex-1 overflow-y-auto">
						<div className="grid grid-cols-1 content-start gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
							<div className="flex flex-col gap-2">
								<Link
									to="/designs/create"
									aria-label="Start with a blank design"
									className="flex aspect-[4/3] items-center justify-center rounded-xl border bg-muted/30 text-muted-foreground outline-none transition-colors hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring"
								>
									<PlusIcon />
								</Link>
								<span className="text-sm font-medium">Start blank</span>
							</div>
							{templates.isPending ? (
								SKELETON_TILES.map((key) => <Skeleton key={key} className="aspect-[4/3] rounded-xl" />)
							) : templates.isLoadingError ? (
								<div
									role="alert"
									className="flex aspect-[4/3] flex-col items-center justify-center gap-3 rounded-xl border p-4 text-center text-sm text-muted-foreground"
								>
									Couldn't load the gallery.
									<Button variant="outline" size="sm" onClick={() => void templates.refetch()}>
										<RotateCwIcon /> Try again
									</Button>
								</div>
							) : templates.data?.length === 0 ? (
								<p className="flex aspect-[4/3] items-center justify-center rounded-xl border p-4 text-center text-sm text-muted-foreground">
									No templates in this category yet.
								</p>
							) : (
								templates.data?.map((t) => <GalleryTemplateCard key={t.id} template={t} />)
							)}
						</div>
						<LoadMore query={templates} />
					</div>
				</motion.div>
			</DialogContent>
		</Dialog>
	);
}
