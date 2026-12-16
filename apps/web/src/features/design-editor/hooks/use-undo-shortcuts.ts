import { useEffect, useEffectEvent } from "react";

/** fields and other typing targets keep the browser's own undo; a colour picker has none */
function isTypingTarget(target: EventTarget | null): boolean {
	if (target instanceof HTMLInputElement && target.type === "color") return false;
	return (
		target instanceof HTMLElement &&
		(target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
	);
}

/** Ctrl/Cmd+Z undoes; Ctrl/Cmd+Shift+Z and Ctrl+Y redo. */
export function useUndoShortcuts(onUndo: () => void, onRedo: () => void): void {
	const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
		if (event.defaultPrevented || event.altKey || isTypingTarget(event.target)) return;
		if (!(event.ctrlKey || event.metaKey)) return;
		const key = event.key.toLowerCase();
		if (key === "z" && !event.shiftKey) onUndo();
		else if ((key === "z" && event.shiftKey) || (key === "y" && event.ctrlKey)) onRedo();
		else return;
		event.preventDefault();
	});

	useEffect(() => {
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, []);
}
