import { useNavigate } from "@tanstack/react-router";
import { TypeToConfirmDialog } from "@/components/shared/type-to-confirm-dialog";
import { Button } from "@/components/ui/button";

type DeleteWorkspaceProps = { name: string; isOnlyWorkspace: boolean };

export function DeleteWorkspace({ name, isOnlyWorkspace }: DeleteWorkspaceProps) {
	const navigate = useNavigate();

	return (
		<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
			<div className="flex max-w-lg flex-col gap-2 text-sm">
				<p>
					Deleting the workspace permanently removes all associated data, including issued
					certificates. As a result, recipients will no longer be able to access them. This action is
					irreversible.
				</p>
				{isOnlyWorkspace && (
					<p className="text-muted-foreground">
						This is your only workspace. Create another one before deleting it.
					</p>
				)}
			</div>
			<TypeToConfirmDialog
				trigger={
					<Button
						variant="link"
						className="h-auto w-fit shrink-0 px-0 text-destructive normal-case"
						disabled={isOnlyWorkspace}
					>
						Delete Workspace
					</Button>
				}
				title={`Delete ${name}?`}
				description="All designs, certificate templates, recipients and issued certificates in this workspace are deleted for everyone. Recipients lose access to their certificates. This can't be undone."
				confirmText={name}
				actionLabel="Delete Workspace"
				// ponytail: no API yet; replace with DELETE /workspace, then switch to another workspace
				onConfirm={() => void navigate({ to: "/dashboard" })}
			/>
		</div>
	);
}
