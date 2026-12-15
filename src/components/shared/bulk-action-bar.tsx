import { XIcon } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

type BulkActionBarProps = {
	/** what is selected, for screen readers, e.g. "Selected certificates actions" */
	label: string;
	/** the bold count, e.g. 10 or "All (21)" */
	count: ReactNode;
	onClear: () => void;
	/** the action buttons (ghost, size sm) */
	children: ReactNode;
};

/**
 * The floating toolbar shown while table rows are selected: the count, the actions and a clear
 * button. Render it inside `<AnimatePresence>` so it slides in and out.
 */
export function BulkActionBar({ label, count, onClear, children }: BulkActionBarProps) {
	return (
		<motion.div
			role="toolbar"
			aria-label={label}
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			exit={{ opacity: 0, y: 16 }}
			transition={{ type: "spring", bounce: 0.1, duration: 0.25 }}
			className="flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
		>
			<span role="status" className="whitespace-nowrap px-2.5 text-sm">
				<span className="font-semibold">{count}</span> selected
			</span>
			<Separator orientation="vertical" className="mx-1 h-5" />
			{children}
			<Separator orientation="vertical" className="mx-1 h-5" />
			<Button variant="ghost" size="icon-sm" aria-label="Clear selection" onClick={onClear}>
				<XIcon />
			</Button>
		</motion.div>
	);
}
