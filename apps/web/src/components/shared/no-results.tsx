import { FilterXIcon, InboxIcon, SearchXIcon, XIcon } from "lucide-react";
import { motion } from "motion/react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { Button } from "@/components/ui/button";

type NoResultsProps = {
	/** plural noun, e.g. "designs" */
	plural: string;
	/** the applied search text; empty when not searching */
	search: string;
	hasFilters: boolean;
	/** omit when the list has no working search */
	onClearSearch?: () => void;
	onClearFilters: () => void;
};

/** shown when a search or filters leave nothing to list; says why and offers a way back */
export function NoResults({ plural, search, hasFilters, onClearSearch, onClearFilters }: NoResultsProps) {
	const isSearching = search !== "" && onClearSearch !== undefined;
	const title = isSearching
		? `No ${plural} match “${search}”${hasFilters ? " with the current filters" : ""}`
		: hasFilters
			? `No ${plural} match the current filters`
			: `No ${plural} yet`;
	const hint = isSearching
		? `Check the spelling, or search for just part of the name${hasFilters ? ", or remove a filter" : ""}.`
		: hasFilters
			? "Try removing a filter or choosing different values."
			: `Once you add ${plural}, they'll show up here.`;

	return (
		<motion.div
			role="status"
			className="flex flex-col items-center justify-center gap-6 px-6 py-20 text-center"
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.22, ease: "easeOut" }}
		>
			<EmptyIllustration icon={isSearching ? SearchXIcon : hasFilters ? FilterXIcon : InboxIcon} />
			<div className="flex max-w-lg flex-col gap-2">
				<h2 className="text-lg font-semibold break-words">{title}</h2>
				<p className="text-sm text-muted-foreground">{hint}</p>
			</div>
			<div className="flex flex-wrap justify-center gap-2">
				{isSearching && (
					<Button variant="outline" onClick={onClearSearch}>
						<XIcon /> Clear search
					</Button>
				)}
				{hasFilters && (
					<Button variant="outline" onClick={onClearFilters}>
						<FilterXIcon /> Clear filters
					</Button>
				)}
			</div>
		</motion.div>
	);
}
