import { ChevronLeftIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ElementRow } from "@/features/design-editor/components/element-row";
import { ElementTile } from "@/features/design-editor/components/element-tile";
import { type ElementAsset, ELEMENT_CATEGORIES } from "@/features/design-editor/element-catalog";

type ElementsPanelProps = { onAdd: (item: ElementAsset) => void };

export function ElementsPanel({ onAdd }: ElementsPanelProps) {
	const [expandedId, setExpandedId] = useState<string | null>(null);
	const expanded = ELEMENT_CATEGORIES.find((c) => c.id === expandedId);

	if (expanded) {
		return (
			<>
				<div className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
					<Button
						variant="ghost"
						size="icon-sm"
						aria-label="Back to all elements"
						onClick={() => setExpandedId(null)}
					>
						<ChevronLeftIcon />
					</Button>
					<span className="font-medium">{expanded.label}</span>
				</div>
				<ul className="grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-3 overflow-y-auto p-4">
					{expanded.items.map((item) => (
						<li key={item.id}>
							<ElementTile item={item} onAdd={onAdd} className="w-full" />
						</li>
					))}
				</ul>
			</>
		);
	}

	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4 font-medium">All Elements</div>
			<div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
				{ELEMENT_CATEGORIES.map((category) => (
					<ElementRow
						key={category.id}
						category={category}
						onShowAll={() => setExpandedId(category.id)}
						onAdd={onAdd}
					/>
				))}
			</div>
		</>
	);
}
