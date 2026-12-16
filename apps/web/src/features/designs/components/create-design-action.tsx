import { useBlocker } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { LoadingButton } from "@/components/shared/loading-button";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useCreateDesign } from "@/features/designs/api/design-mutations";
import { designProblem } from "@/features/designs/design-problem";
import type { Design } from "@/features/designs/schemas";
import { isApiError } from "@/lib/api-client";
import type { DesignDocument } from "@paperstamp/shared/design-document";

type CreateDesignActionProps = {
	workspaceId: string;
	name: string;
	document: DesignDocument;
	onCreated: (design: Design) => void;
};

/**
 * The new-design header's Create button. Nothing is saved until it's clicked (then the edit page
 * autosaves), so leaving with edits asks first.
 */
export function CreateDesignAction({ workspaceId, name, document, onCreated }: CreateDesignActionProps) {
	const createDesign = useCreateDesign(workspaceId);
	const values = { name: name.trim(), document };
	const problem = designProblem(values);
	const snapshot = JSON.stringify(values);
	const [initialSnapshot] = useState(snapshot);
	const isCreatedRef = useRef(false);
	const hasUnsavedEdits = () => snapshot !== initialSnapshot && !isCreatedRef.current;

	const blocker = useBlocker({
		// signing out has its own warning
		shouldBlockFn: ({ next }) => hasUnsavedEdits() && next.pathname !== "/sign-in",
		enableBeforeUnload: hasUnsavedEdits,
		withResolver: true,
	});

	function handleCreate() {
		createDesign.mutate(
			{ ...values, kind: "certificate" },
			{
				onSuccess: (design) => {
					isCreatedRef.current = true;
					onCreated(design);
				},
			},
		);
	}

	return (
		<>
			{problem && (
				<span role="status" className="shrink-0 text-sm text-destructive">
					{problem}
				</span>
			)}
			{createDesign.isError && (
				<span role="alert" className="shrink-0 text-sm text-destructive">
					{isApiError(createDesign.error) ? createDesign.error.message : "Couldn't save the design."}
				</span>
			)}
			<LoadingButton
				isLoading={createDesign.isPending}
				loadingText="Creating…"
				disabled={problem !== null}
				onClick={handleCreate}
			>
				{createDesign.isError ? "Try Again" : "Create Design Template"}
			</LoadingButton>
			<AlertDialog
				open={blocker.status === "blocked"}
				onOpenChange={(open) => {
					if (!open) blocker.reset?.();
				}}
			>
				<AlertDialogContent>
					<AlertDialogHeader>
						<AlertDialogTitle>Leave without creating?</AlertDialogTitle>
						<AlertDialogDescription>
							This design template hasn't been created yet, so your changes will be lost.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel>Keep Editing</AlertDialogCancel>
						<AlertDialogAction variant="destructive" onClick={() => blocker.proceed?.()}>
							Leave
						</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</>
	);
}
