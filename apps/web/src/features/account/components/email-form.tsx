import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { type EmailValues, emailSchema } from "@/features/account/schemas";

type EmailFormProps = {
	email: string;
	/** accounts with a password confirm it; social-only accounts re-verify by email link */
	hasPassword: boolean;
};

export function EmailForm({ email, hasPassword }: EmailFormProps) {
	const {
		register,
		handleSubmit,
		reset,
		setError,
		formState: { errors, dirtyFields, isSubmitting },
	} = useForm<EmailValues>({
		resolver: zodResolver(emailSchema),
		defaultValues: { email, currentPassword: "" },
	});

	// ponytail: no API yet; the server should email a confirmation link to the new address before switching
	const onSubmit = handleSubmit((values) => {
		if (hasPassword && !values.currentPassword) {
			setError("currentPassword", { message: "Enter your current password" });
			return;
		}
		reset({ email: values.email, currentPassword: "" });
		toast.success(`We sent a confirmation link to ${values.email}`);
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field data-invalid={!!errors.email}>
					<FieldLabel htmlFor="account-email">Email</FieldLabel>
					<Input
						id="account-email"
						type="email"
						autoComplete="email"
						aria-invalid={!!errors.email}
						aria-describedby="account-email-hint"
						{...register("email")}
					/>
					{errors.email ? (
						<FieldError errors={[errors.email]} />
					) : (
						<FieldDescription id="account-email-hint">
							Changes take effect once you confirm the new address.
						</FieldDescription>
					)}
				</Field>
				{dirtyFields.email && hasPassword && (
					<Field data-invalid={!!errors.currentPassword}>
						<FieldLabel htmlFor="account-email-password">Current password</FieldLabel>
						<PasswordInput
							id="account-email-password"
							autoComplete="current-password"
							aria-invalid={!!errors.currentPassword}
							{...register("currentPassword")}
						/>
						<FieldError errors={[errors.currentPassword]} />
					</Field>
				)}
				<Button type="submit" className="w-fit" disabled={!dirtyFields.email || isSubmitting}>
					Save
				</Button>
			</FieldGroup>
		</form>
	);
}
