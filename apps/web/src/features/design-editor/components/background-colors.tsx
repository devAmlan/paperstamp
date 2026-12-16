import { useQuery } from "@tanstack/react-query";
import { artworkColorsQueryOptions } from "@/features/design-editor/api/artwork-queries";
import { ColorPicker } from "@/components/shared/color-picker";
import { isRecolorable, PAGE_COLOR } from "@/features/design-editor/element-catalog";
import type { ImageElement } from "@/features/design-editor/editor-store";

type BackgroundColorsProps = {
	background: ImageElement | undefined;
	onChange: (original: string, color: string) => void;
};

/** a swatch per colour of the background; with an uploaded image or none, one that makes it a plain colour */
export function BackgroundColors({ background, onChange }: BackgroundColorsProps) {
	const artworkId = background && isRecolorable(background.uploadId) ? background.uploadId : PAGE_COLOR.id;
	const { data: originals = [] } = useQuery(artworkColorsQueryOptions(artworkId));
	return originals.map((original, index) => (
		<ColorPicker
			key={original}
			label={originals.length > 1 ? `Background color ${index + 1}` : "Background color"}
			value={background?.colors?.[original] ?? original}
			onChange={(color) => onChange(original, color)}
		/>
	));
}
