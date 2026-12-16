import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type WorkspaceNameValues, workspaceNameSchema } from "@/features/workspace-settings/schemas";
import { isApiError } from "@/lib/api-client";
import { useUpdateWorkspace } from "@/lib/workspace";

const REQUIRED_MARK = (
	<span aria-hidden className="text-destructive">
		*
	</span>
);

type WorkspaceGeneralFormProps = { id: string; name: string; canEdit: boolean };

export function WorkspaceGeneralForm({ id, name, canEdit }: WorkspaceGeneralFormProps) {
	const updateWorkspace = useUpdateWorkspace();
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isDirty, isSubmitting },
	} = useForm<WorkspaceNameValues>({ resolver: zodResolver(workspaceNameSchema), defaultValues: { name } });

	const onSubmit = handleSubmit(async (values) => {
		try {
			const workspace = await updateWorkspace.mutateAsync(values);
			reset({ name: workspace.name });
			toast.success("Workspace name saved");
		} catch (error) {
			toast.error(
				isApiError(error) ? error.message : "Couldn't save the workspace name. Please try again.",
			);
		}
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field>
					<FieldLabel htmlFor="workspace-id" className="text-base">
						Workspace ID {REQUIRED_MARK}
					</FieldLabel>
					<FieldDescription id="workspace-id-hint">
						This is a unique internal identifier for your workspace.
					</FieldDescription>
					<Input
						id="workspace-id"
						value={id}
						readOnly
						aria-describedby="workspace-id-hint"
						className="bg-muted text-muted-foreground"
					/>
				</Field>
				<Field data-invalid={!!errors.name}>
					<FieldLabel htmlFor="workspace-name" className="text-base">
						Workspace Name {REQUIRED_MARK}
					</FieldLabel>
					<FieldDescription id="workspace-name-hint">
						{canEdit
							? "This is the internal name of your workspace in Paperstamp."
							: "Only workspace owners and admins can change the name."}
					</FieldDescription>
					<Input
						id="workspace-name"
						required
						readOnly={!canEdit}
						aria-invalid={!!errors.name}
						aria-describedby="workspace-name-hint"
						{...register("name")}
					/>
					<FieldError errors={[errors.name]} />
				</Field>
				<Button type="submit" className="w-fit" disabled={!canEdit || !isDirty || isSubmitting}>
					Save
				</Button>
			</FieldGroup>
		</form>
	);
}
