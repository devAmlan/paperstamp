import { type HTMLMotionProps, motion } from "motion/react";
import { TableRow } from "@/components/ui/table";

const MotionTableRow = motion.create(TableRow);

/** delay between consecutive rows entering; capped so a long page still settles quickly */
const STAGGER_SECONDS = 0.03;
const MAX_STAGGERED_ROWS = 12;

/** rows that stay slide to their new place (position only, no resizing) */
const LAYOUT_TRANSITION = { type: "spring", bounce: 0, duration: 0.3 } as const;

type AnimatedTableRowProps = HTMLMotionProps<"tr"> & {
	/** position in the list, for the entering stagger */
	index: number;
};

/**
 * A table row for lists that filter, sort and page: new rows rise in (staggered), rows that stay
 * glide to their new position, and removed rows leave at once so the table never holds both the
 * old and the new set. Give it a stable `key` (the item id).
 */
export function AnimatedTableRow({ index, ...props }: AnimatedTableRowProps) {
	return (
		<MotionTableRow
			layout="position"
			initial={{ opacity: 0, y: 8 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{
				opacity: { duration: 0.22, ease: "easeOut", delay: Math.min(index, MAX_STAGGERED_ROWS) * STAGGER_SECONDS },
				y: { duration: 0.22, ease: "easeOut", delay: Math.min(index, MAX_STAGGERED_ROWS) * STAGGER_SECONDS },
				layout: LAYOUT_TRANSITION,
			}}
			{...props}
		/>
	);
}
