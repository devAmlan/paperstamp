import { type Attribute, BUILT_IN_ATTRIBUTES, type Issuer } from "@/features/design-editor/attributes";
import type { EditorDocument } from "@/features/design-editor/design-document";
import type { EditorElement } from "@/features/design-editor/editor-store";
import { VERIFICATION_URL_PLACEHOLDER, verificationUrl } from "@/features/design-editor/qr";
import { formatDate } from "@paperstamp/shared/date-format";

/** sample value per placeholder */
export type PreviewData = Readonly<Record<string, string>>;

/** the text of an element that can hold placeholders */
function placeholderText(element: EditorElement): string[] {
	switch (element.kind) {
		case "text":
			return [element.text];
		case "qr":
			// the verification link is built from the certificate UUID
			return [element.value.replaceAll(VERIFICATION_URL_PLACEHOLDER, "[certificate.uuid]")];
		case "image":
			return [];
		default: {
			const unreachable: never = element;
			return unreachable;
		}
	}
}

/** attributes whose placeholder appears in the design, in catalogue order */
export function usedAttributes(
	elements: readonly EditorElement[],
	customAttributes: readonly Attribute[],
): Attribute[] {
	const texts = elements.flatMap(placeholderText);
	return [...BUILT_IN_ATTRIBUTES, ...customAttributes].filter((a) =>
		texts.some((t) => t.includes(a.placeholder)),
	);
}

export function samplePreviewData(attributes: readonly Attribute[], issuer: Issuer): PreviewData {
	return Object.fromEntries(attributes.map((a) => [a.placeholder, a.sample(issuer)]));
}

/** pure: the design as it will look once issued with `data` */
export function resolvePlaceholders(
	{ elements, customAttributes, dateFormat }: Pick<EditorDocument, "elements" | "customAttributes" | "dateFormat">,
	data: PreviewData,
): EditorElement[] {
	const dates = new Set(
		[...BUILT_IN_ATTRIBUTES, ...customAttributes].filter((a) => a.type === "date").map((a) => a.placeholder),
	);
	const entries = Object.entries(data).map(([placeholder, value]): [string, string] => [
		placeholder,
		dates.has(placeholder) ? formatDate(value, dateFormat) : value,
	]);
	const resolve = (text: string) =>
		entries.reduce((result, [placeholder, value]) => result.replaceAll(placeholder, value), text);
	return elements.map((element) => {
		switch (element.kind) {
			case "text":
				return { ...element, text: resolve(element.text) };
			case "qr":
				return {
					...element,
					value: resolve(
						element.value.replaceAll(
							VERIFICATION_URL_PLACEHOLDER,
							verificationUrl(data["[certificate.uuid]"] ?? "[certificate.uuid]"),
						),
					),
				};
			case "image":
				return element;
			default: {
				const unreachable: never = element;
				return unreachable;
			}
		}
	});
}
