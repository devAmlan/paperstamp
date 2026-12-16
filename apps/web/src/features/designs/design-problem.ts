import { type DesignDocument, hasRecipientName, RECIPIENT_NAME } from "@paperstamp/shared/design-document";

/** What keeps a design from being saved, if anything; the API checks the same. */
export function designProblem({ name, document }: { name: string; document: DesignDocument }): string | null {
	if (name.trim() === "") return "Add a name to save";
	if (!hasRecipientName(document.elements)) return `Add ${RECIPIENT_NAME} to save`;
	return null;
}
