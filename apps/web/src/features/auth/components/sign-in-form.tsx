import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/shared/loading-button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/shared/password-input";
import { useSignIn } from "@/features/auth/api/auth-mutations";
import { type SignInValues, signInSchema } from "@/features/auth/schemas";
import { isApiError, isServerUnreachable } from "@/lib/api-client";
import { safeRedirectPath } from "@/lib/session";

/** shared by every attempt, so a retry replaces the last error instead of stacking */
const SIGN_IN_ERROR_TOAST_ID = "sign-in-error";

type SignInFormProps = {
	/** where to go after signing in, e.g. the page that sent the user here */
	redirectTo?: string;
};

export function SignInForm({ redirectTo }: SignInFormProps) {
	const navigate = useNavigate();
	const signIn = useSignIn();
	const {
		register,
		handleSubmit,
		formState: { errors, isSubmitting },
	} = useForm<SignInValues>({
		resolver: zodResolver(signInSchema),
		defaultValues: { email: "", password: "" },
	});

	const onSubmit = handleSubmit(async (values) => {
		toast.dismiss(SIGN_IN_ERROR_TOAST_ID);
		try {
			await signIn.mutateAsync(values);
		} catch (error) {
			const hasUserMessage =
				isApiError(error, 401) || isApiError(error, 400) || isServerUnreachable(error);
			toast.error(
				hasUserMessage && error instanceof Error
					? error.message
					: "Couldn't sign in. Please try again.",
				{ id: SIGN_IN_ERROR_TOAST_ID },
			);
			return;
		}
		const href = safeRedirectPath(redirectTo);
		await (href ? navigate({ href }) : navigate({ to: "/dashboard" }));
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field data-invalid={!!errors.email}>
					<FieldLabel htmlFor="sign-in-email">Email</FieldLabel>
					<Input
						id="sign-in-email"
						type="email"
						autoComplete="email"
						placeholder="john@acme.com"
						className="h-11"
						aria-invalid={!!errors.email}
						{...register("email")}
					/>
					<FieldError errors={[errors.email]} />
				</Field>
				<Field data-invalid={!!errors.password}>
					<FieldLabel htmlFor="sign-in-password">Password</FieldLabel>
					<PasswordInput
						id="sign-in-password"
						autoComplete="current-password"
						placeholder="••••••••"
						className="h-11"
						aria-invalid={!!errors.password}
						{...register("password")}
					/>
					<FieldError errors={[errors.password]} />
				</Field>
				<LoadingButton
					type="submit"
					size="lg"
					className="h-11 w-full"
					isLoading={isSubmitting}
					loadingText="Signing in…"
				>
					Sign in
				</LoadingButton>
			</FieldGroup>
		</form>
	);
}
