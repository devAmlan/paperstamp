import type { EditorSession } from "@/features/design-editor/components/design-editor";
import type { Design } from "@/features/designs/schemas";

/** what the new-design page has open, kept up to date while it's mounted */
export type LiveEditor = { name: string; session: EditorSession };

let created: { design: Design; editor: { readonly current: LiveEditor | null } } | null = null;

/**
 * Hands the new-design page's editor to the edit page it moves to, so editing carries on where it
 * was. A ref, as edits can still be made until the edit page is on screen.
 */
export function handOffEditor(design: Design, editor: { readonly current: LiveEditor | null }) {
	created = { design, editor };
}

/** The editor handed over for this design, unless the design was changed since. */
export function handedOffEditor(design: Design): LiveEditor | null {
	const isSame =
		created?.design.id === design.id && created.design.updatedAt.getTime() === design.updatedAt.getTime();
	return isSame ? (created?.editor.current ?? null) : null;
}

export function clearHandedOffEditor() {
	created = null;
}

type Caret = { label: string; start: number; end: number };

/** The labelled text field being typed in, and where. */
export function currentCaret(): Caret | null {
	const field = document.activeElement;
	if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)) return null;
	const label = field.getAttribute("aria-label");
	// no selection: not a text field, e.g. a colour picker
	if (!label || field.selectionStart === null || field.selectionEnd === null) return null;
	return { label, start: field.selectionStart, end: field.selectionEnd };
}

/** Continues typing in the same field of the page now on screen. */
export function restoreCaret({ label, start, end }: Caret) {
	const field = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
		`:is(input, textarea)[aria-label="${CSS.escape(label)}"]`,
	);
	field?.focus();
	field?.setSelectionRange(start, end);
}
