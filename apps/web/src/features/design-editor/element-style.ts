import type { CSSProperties } from "react";
import { LINE_HEIGHT, type TextElement } from "@/features/design-editor/editor-store";
import { fontClassName, fontFamilyCss } from "@/features/design-editor/fonts";
import { cn } from "@/lib/utils";

/** logical page px → a length that tracks the page's rendered width (the page is a size container) */
export function pageUnit(pageWidth: number): (n: number) => string {
	return (n) => `${(n / pageWidth) * 100}cqw`;
}

export function textClassName(element: TextElement): string {
	return cn(
		"block w-full break-words whitespace-pre-wrap",
		fontClassName(element.fontFamily),
		element.isUppercase && "uppercase",
		element.isItalic && "italic",
		element.isUnderlined && "underline",
	);
}

export function textStyle(element: TextElement, u: (n: number) => string): CSSProperties {
	return {
		fontFamily: fontFamilyCss(element.fontFamily),
		fontSize: u(element.fontSize),
		fontWeight: element.fontWeight,
		letterSpacing: u(element.letterSpacing),
		lineHeight: element.lineHeight ?? LINE_HEIGHT,
		textAlign: element.textAlign ?? "center",
		color: element.color,
	};
}
