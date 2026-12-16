import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { redirectIfSignedIn } from "@/lib/route-guards";

export const Route = createFileRoute("/sign-up")({
	beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
	component: SignUpPage,
});

function SignUpPage() {
	return (
		<AuthLayout
			title="Create your account"
			headerAction={
				<Button variant="link" className="px-0" nativeButton={false} render={<Link to="/sign-in" />}>
					Log in
				</Button>
			}
		>
			<SignUpForm />
		</AuthLayout>
	);
}
