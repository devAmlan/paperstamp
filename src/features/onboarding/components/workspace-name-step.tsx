import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/shared/loading-button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
	type WorkspaceNameStepValues,
	workspaceNameStepSchema,
} from "@/features/onboarding/schemas";
import { isApiError } from "@/lib/api-client";
import { useUpdateWorkspace } from "@/lib/workspace";

type WorkspaceNameStepProps = {
	currentName: string;
	defaultName: string;
	onDone: () => void;
};

export function WorkspaceNameStep({ currentName, defaultName, onDone }: WorkspaceNameStepProps) {
	const updateWorkspace = useUpdateWorkspace();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<WorkspaceNameStepValues>({
		resolver: zodResolver(workspaceNameStepSchema),
		defaultValues: { name: defaultName },
	});

	const onSubmit = handleSubmit(async ({ name }) => {
		if (name !== currentName) {
			try {
				await updateWorkspace.mutateAsync({ name });
			} catch (error) {
				toast.error(
					isApiError(error) ? error.message : "Couldn't save the workspace name. Please try again.",
				);
				return;
			}
		}
		onDone();
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field data-invalid={!!errors.name}>
					<FieldLabel htmlFor="onboarding-workspace-name">Workspace name</FieldLabel>
					<Input
						id="onboarding-workspace-name"
						placeholder="Acme Academy"
						autoComplete="organization"
						autoFocus
						className="h-11"
						aria-invalid={!!errors.name}
						aria-describedby="onboarding-workspace-name-hint"
						{...register("name")}
					/>
					{errors.name ? (
						<FieldError errors={[errors.name]} />
					) : (
						<FieldDescription id="onboarding-workspace-name-hint">
							Usually your organization's name. It's shown as the issuer on your certificates, and you
							can change it later in settings.
						</FieldDescription>
					)}
				</Field>
				<LoadingButton
					type="submit"
					size="lg"
					className="h-11 w-full"
					isLoading={isSubmitting}
					loadingText="Saving…"
				>
					Continue
				</LoadingButton>
			</FieldGroup>
		</form>
	);
}
