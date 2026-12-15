import { useEffect } from "react";
import type { EditorElement } from "@/features/design-editor/editor-store";
import { loadFont } from "@/features/design-editor/fonts";

/** Loads the Google fonts these elements use. */
export function useFonts(elements: readonly EditorElement[]): void {
	useEffect(() => {
		for (const element of elements) {
			if (element.kind === "text") loadFont(element.fontFamily);
		}
	}, [elements]);
}
