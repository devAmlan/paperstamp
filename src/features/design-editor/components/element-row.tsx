import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { type UIEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { ElementTile } from "@/features/design-editor/components/element-tile";
import type { ElementAsset, ElementCategory } from "@/features/design-editor/element-catalog";

type ElementRowProps = {
	category: ElementCategory;
	onShowAll: () => void;
	onAdd: (item: ElementAsset) => void;
};

/** one category as a horizontally scrolling strip */
export function ElementRow({ category, onShowAll, onAdd }: ElementRowProps) {
	const scrollerRef = useRef<HTMLUListElement>(null);
	const [canScrollPrev, setCanScrollPrev] = useState(false);
	const [canScrollNext, setCanScrollNext] = useState(true);

	function handleScroll(e: UIEvent<HTMLUListElement>) {
		const { scrollLeft, scrollWidth, clientWidth } = e.currentTarget;
		setCanScrollPrev(scrollLeft > 1);
		setCanScrollNext(scrollLeft + clientWidth < scrollWidth - 1);
	}

	function scrollByPage(direction: 1 | -1) {
		const scroller = scrollerRef.current;
		if (scroller) scroller.scrollBy({ left: direction * scroller.clientWidth * 0.8, behavior: "smooth" });
	}

	return (
		<section className="flex flex-col gap-3" aria-labelledby={`elements-${category.id}`}>
			<div className="flex items-center justify-between">
				<h3 id={`elements-${category.id}`} className="text-sm font-medium">
					{category.label}
				</h3>
				<Button variant="link" size="sm" className="h-auto px-0 normal-case" onClick={onShowAll}>
					Show All
				</Button>
			</div>
			<div className="relative">
				<ul
					ref={scrollerRef}
					onScroll={handleScroll}
					className="flex snap-x gap-3 overflow-x-auto pr-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					{category.items.map((item) => (
						<li key={item.id} className="w-28 shrink-0 snap-start">
							<ElementTile item={item} onAdd={onAdd} className="w-full" />
						</li>
					))}
				</ul>
				{/* centred with margins, not a transform: the button's pressed state moves it with translate */}
				{canScrollPrev && (
					<Button
						variant="outline"
						size="icon-sm"
						aria-label={`Previous ${category.label.toLowerCase()}`}
						onClick={() => scrollByPage(-1)}
						className="absolute inset-y-0 left-0 my-auto rounded-full bg-background shadow-sm"
					>
						<ChevronLeftIcon />
					</Button>
				)}
				{canScrollNext && (
					<Button
						variant="outline"
						size="icon-sm"
						aria-label={`More ${category.label.toLowerCase()}`}
						onClick={() => scrollByPage(1)}
						className="absolute inset-y-0 right-0 my-auto rounded-full bg-background shadow-sm"
					>
						<ChevronRightIcon />
					</Button>
				)}
			</div>
		</section>
	);
}
