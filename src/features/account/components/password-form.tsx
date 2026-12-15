import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { type PasswordValues, passwordSchema } from "@/features/account/schemas";
import { useLeaveSession } from "@/hooks/use-sign-out";
import { apiFetch, isApiError } from "@/lib/api-client";

const EMPTY: PasswordValues = { currentPassword: "", newPassword: "", confirmPassword: "" };

type PasswordFormProps = {
	/** false when the account only signs in with Google */
	hasPassword: boolean;
	onDone: () => void;
};

export function PasswordForm({ hasPassword, onDone }: PasswordFormProps) {
	const leaveSession = useLeaveSession();
	const {
		register,
		handleSubmit,
		reset,
		formState: { errors, isDirty, isSubmitting },
	} = useForm<PasswordValues>({
		resolver: zodResolver(passwordSchema(hasPassword)),
		defaultValues: EMPTY,
	});

	// ponytail: setting a first password (Google-only accounts) has no API yet
	const onSubmit = handleSubmit(async (values) => {
		try {
			await apiFetch("/v1/auth/change-password", {
				method: "POST",
				body: { currentPassword: values.currentPassword, newPassword: values.newPassword },
			});
			reset(EMPTY);
			onDone();
			// the server signed this account out everywhere, this session included
			toast.success(
				hasPassword
					? "Password changed. Sign in again with your new password."
					: "Password set. Sign in again with your new password.",
			);
			await leaveSession();
		} catch (error) {
			toast.error(isApiError(error) ? error.message : "Couldn't change the password. Please try again.");
		}
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				{hasPassword && (
					<Field data-invalid={!!errors.currentPassword}>
						<FieldLabel htmlFor="account-current-password">Current password</FieldLabel>
						<PasswordInput
							id="account-current-password"
							autoComplete="current-password"
							aria-invalid={!!errors.currentPassword}
							{...register("currentPassword")}
						/>
						<FieldError errors={[errors.currentPassword]} />
					</Field>
				)}
				<Field data-invalid={!!errors.newPassword}>
					<FieldLabel htmlFor="account-new-password">New password</FieldLabel>
					<PasswordInput
						id="account-new-password"
						autoComplete="new-password"
						aria-invalid={!!errors.newPassword}
						aria-describedby="account-new-password-hint"
						{...register("newPassword")}
					/>
					{errors.newPassword ? (
						<FieldError errors={[errors.newPassword]} />
					) : (
						<FieldDescription id="account-new-password-hint">At least 8 characters.</FieldDescription>
					)}
				</Field>
				<Field data-invalid={!!errors.confirmPassword}>
					<FieldLabel htmlFor="account-confirm-password">Confirm new password</FieldLabel>
					<PasswordInput
						id="account-confirm-password"
						autoComplete="new-password"
						aria-invalid={!!errors.confirmPassword}
						{...register("confirmPassword")}
					/>
					<FieldError errors={[errors.confirmPassword]} />
				</Field>
				<Button type="submit" className="w-full" disabled={!isDirty || isSubmitting}>
					{hasPassword ? "Change Password" : "Set Password"}
				</Button>
			</FieldGroup>
		</form>
	);
}
