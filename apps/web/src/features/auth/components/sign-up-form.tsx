import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate } from "@tanstack/react-router";
import { useForm } from "react-hook-form";
import { toast } from "@/lib/toast";
import { LoadingButton } from "@/components/shared/loading-button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/shared/password-input";
import { useSignUp } from "@/features/auth/api/auth-mutations";
import { type SignUpValues, signUpSchema } from "@/features/auth/schemas";
import { isApiError, isServerUnreachable } from "@/lib/api-client";

export function SignUpForm() {
	const navigate = useNavigate();
	const signUp = useSignUp();
	const {
		register,
		handleSubmit,
		setError,
		formState: { errors, isSubmitting },
	} = useForm<SignUpValues>({
		resolver: zodResolver(signUpSchema),
		defaultValues: { name: "", email: "", password: "" },
	});

	const onSubmit = handleSubmit(async (values) => {
		try {
			await signUp.mutateAsync(values);
		} catch (error) {
			if (isApiError(error, 409)) {
				setError("email", { message: "An account with this email already exists" });
			} else if (isApiError(error, 400)) {
				setError("root", { message: error.message });
			} else if (isServerUnreachable(error) && error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Couldn't create your account. Please try again.");
			}
			return;
		}
		await navigate({ to: "/onboarding" });
	});

	return (
		<form onSubmit={onSubmit} noValidate>
			<FieldGroup>
				<Field data-invalid={!!errors.name}>
					<FieldLabel htmlFor="sign-up-name">Full name</FieldLabel>
					<Input
						id="sign-up-name"
						autoComplete="name"
						placeholder="John Doe"
						className="h-11"
						aria-invalid={!!errors.name}
						{...register("name")}
					/>
					<FieldError errors={[errors.name]} />
				</Field>
				<Field data-invalid={!!errors.email}>
					<FieldLabel htmlFor="sign-up-email">Work email</FieldLabel>
					<Input
						id="sign-up-email"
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
					<FieldLabel htmlFor="sign-up-password">Password</FieldLabel>
					<PasswordInput
						id="sign-up-password"
						autoComplete="new-password"
						placeholder="••••••••"
						className="h-11"
						aria-invalid={!!errors.password}
						aria-describedby="sign-up-password-hint"
						{...register("password")}
					/>
					{errors.password ? (
						<FieldError errors={[errors.password]} />
					) : (
						<FieldDescription id="sign-up-password-hint">At least 8 characters.</FieldDescription>
					)}
				</Field>
				<FieldError errors={[errors.root]} />
				<LoadingButton
					type="submit"
					size="lg"
					className="h-11 w-full"
					isLoading={isSubmitting}
					loadingText="Creating account…"
				>
					Create account
				</LoadingButton>
			</FieldGroup>
		</form>
	);
}
