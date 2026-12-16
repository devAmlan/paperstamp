import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/shared/loading-button";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type SupportEmailStepValues, supportEmailStepSchema } from "@/features/onboarding/schemas";
import { isApiError } from "@/lib/api-client";
import { useUpdateWorkspace } from "@/lib/workspace";

type SupportEmailStepProps = {
	currentEmail: string | null;
	userEmail: string;
	onBack: () => void;
	onDone: () => void;
};

export function SupportEmailStep({ currentEmail, userEmail, onBack, onDone }: SupportEmailStepProps) {
	const updateWorkspace = useUpdateWorkspace();
	const {
		register,
		handleSubmit,
		setValue,
		formState: { errors, isSubmitting },
	} = useForm<SupportEmailStepValues>({
		resolver: zodResolver(supportEmailStepSchema),
		defaultValues: { supportEmail: currentEmail ?? "" },
	});

	const onSubmit = handleSubmit(async ({ supportEmail }) => {
		const next = supportEmail === "" ? null : supportEmail;
		if (next !== currentEmail) {
			try {
				await updateWorkspace.mutateAsync({ supportEmail: next });
			} catch (error) {
				toast.error(
					isApiError(error) ? error.message : "Couldn't save the support email. Please try again.",
				);
				return;
			}
		}
		onDone();
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field data-invalid={!!errors.supportEmail}>
					<div className="flex items-center justify-between gap-2">
						<FieldLabel htmlFor="onboarding-support-email">
							Support email <span className="font-normal text-muted-foreground">(optional)</span>
						</FieldLabel>
						<Button
							type="button"
							variant="link"
							size="sm"
							className="h-auto px-0 normal-case"
							onClick={() =>
								setValue("supportEmail", userEmail, { shouldDirty: true, shouldValidate: true })
							}
						>
							Use {userEmail}
						</Button>
					</div>
					<Input
						id="onboarding-support-email"
						type="email"
						placeholder="support@acme.com"
						autoComplete="email"
						autoFocus
						className="h-11"
						aria-invalid={!!errors.supportEmail}
						aria-describedby="onboarding-support-email-hint"
						{...register("supportEmail")}
					/>
					{errors.supportEmail ? (
						<FieldError errors={[errors.supportEmail]} />
					) : (
						<FieldDescription id="onboarding-support-email-hint">
							Recipients can contact this address about their certificates. Leave it empty to add it
							later.
						</FieldDescription>
					)}
				</Field>
				<div className="flex gap-2">
					<Button type="button" variant="outline" size="lg" className="h-11" onClick={onBack}>
						Back
					</Button>
					<LoadingButton
						type="submit"
						size="lg"
						className="h-11 flex-1"
						isLoading={isSubmitting}
						loadingText="Saving…"
					>
						Continue
					</LoadingButton>
				</div>
			</FieldGroup>
		</form>
	);
}
