import { ColorPicker } from "@/components/shared/color-picker";
import { artworkColors } from "@/features/design-editor/element-catalog";
import type { ElementPatch, ImageElement } from "@/features/design-editor/editor-store";

type ShapeColorsProps = { element: ImageElement; onChange: (patch: ElementPatch) => void };

/** a colour picker per colour of an Elements-panel shape; nothing for uploaded images */
export function ShapeColors({ element, onChange }: ShapeColorsProps) {
	const originals = artworkColors(element.uploadId);
	return originals.map((original, index) => (
		<ColorPicker
			key={original}
			label={originals.length > 1 ? `Color ${index + 1}` : "Color"}
			value={element.colors?.[original] ?? original}
			onChange={(color) => onChange({ colors: { ...element.colors, [original]: color } })}
		/>
	));
}
