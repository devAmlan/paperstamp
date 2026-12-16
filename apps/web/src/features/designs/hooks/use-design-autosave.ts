import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useUpdateDesign } from "@/features/designs/api/design-mutations";
import { designProblem } from "@/features/designs/design-problem";
import type { DesignDocument } from "@paperstamp/shared/design-document";

/** wait for a pause in editing before saving */
const AUTOSAVE_DELAY_MS = 1000;

export type AutosaveStatus = "saved" | "unsaved" | "saving" | "error" | "invalid";

export type AutosaveValues = { name: string; document: DesignDocument };

type Pending = { snapshot: string; values: AutosaveValues };

type Autosave = { status: AutosaveStatus; problem: string | null; error: Error | null; retry: () => void };

/**
 * Saves the design shortly after every change. `saved`: what the server has to begin with.
 * Saves never overlap: a change made while one is in flight is sent once it settles.
 */
export function useDesignAutosave(
	workspaceId: string,
	designId: string,
	saved: AutosaveValues,
	values: AutosaveValues,
): Autosave {
	const updateDesign = useUpdateDesign(workspaceId, designId);
	const name = values.name.trim();
	const snapshot = JSON.stringify({ name, document: values.document });
	const [savedSnapshot, setSavedSnapshot] = useState(() =>
		JSON.stringify({ name: saved.name.trim(), document: saved.document }),
	);
	const [failedSnapshot, setFailedSnapshot] = useState<string | null>(null);
	const latestRef = useRef<Pending>({ snapshot, values: { name, document: values.document } });
	const isSavingRef = useRef(false);

	const isDirty = snapshot !== savedSnapshot;
	const problem = designProblem(values);
	const isInvalid = problem !== null;

	function save() {
		const sent = latestRef.current;
		if (isSavingRef.current || designProblem(sent.values) !== null) return;
		isSavingRef.current = true;
		updateDesign.mutate(sent.values, {
			onSuccess: () => {
				setSavedSnapshot(sent.snapshot);
				setFailedSnapshot(null);
			},
			onError: () => setFailedSnapshot(sent.snapshot),
			onSettled: () => {
				isSavingRef.current = false;
				// edits made during the request: send them now
				if (latestRef.current.snapshot !== sent.snapshot) save();
			},
		});
	}

	const saveAfterPause = useEffectEvent(save);

	useEffect(() => {
		latestRef.current = { snapshot, values: { name, document: values.document } };
	});

	// syncs the edited design to the server; keyed by content, so re-renders don't postpone it
	// biome-ignore lint/correctness/useExhaustiveDependencies: snapshot is the trigger, not a value read here
	useEffect(() => {
		if (!isDirty || isInvalid) return;
		const timer = window.setTimeout(saveAfterPause, AUTOSAVE_DELAY_MS);
		return () => window.clearTimeout(timer);
	}, [snapshot, isDirty, isInvalid]);

	// asks before leaving with changes the server doesn't have yet
	useEffect(() => {
		if (!isDirty) return;
		function handleBeforeUnload(event: BeforeUnloadEvent) {
			event.preventDefault();
		}
		window.addEventListener("beforeunload", handleBeforeUnload);
		return () => window.removeEventListener("beforeunload", handleBeforeUnload);
	}, [isDirty]);

	const status: AutosaveStatus = !isDirty
		? "saved"
		: isInvalid
			? "invalid"
			: updateDesign.isPending
				? "saving"
				: failedSnapshot === snapshot
					? "error"
					: "unsaved";

	return { status, problem, error: updateDesign.error, retry: save };
}
