import { Reorder } from "motion/react";
import { LayerRow } from "@/features/design-editor/components/layer-row";
import type { EditorAction, EditorElement } from "@/features/design-editor/editor-store";

type LayersPanelProps = {
	/** paint order: last is on top */
	elements: readonly EditorElement[];
	selectedId: string | null;
	dispatch: (action: EditorAction) => void;
};

export function LayersPanel({ elements, selectedId, dispatch }: LayersPanelProps) {
	// show the top layer first, like the canvas stacking reads
	const layers = elements.toReversed();

	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4 font-medium">Layers</div>
			<div className="min-h-0 flex-1 overflow-y-auto p-4">
				{layers.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Your design has no layers yet. Add text or uploads to see them here.
					</p>
				) : (
					<Reorder.Group
						as="ul"
						axis="y"
						values={layers}
						onReorder={(next: EditorElement[]) =>
							dispatch({ type: "setOrder", ids: next.toReversed().map((e) => e.id) })
						}
						className="flex flex-col gap-2"
						aria-label="Layers, top first"
					>
						{layers.map((element) => (
							<LayerRow
								key={element.id}
								element={element}
								isSelected={element.id === selectedId}
								dispatch={dispatch}
							/>
						))}
					</Reorder.Group>
				)}
			</div>
		</>
	);
}
