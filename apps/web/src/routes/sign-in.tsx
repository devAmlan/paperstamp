import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { redirectIfSignedIn } from "@/lib/route-guards";

const searchSchema = z.object({ redirect: z.string().optional() });

export const Route = createFileRoute("/sign-in")({
	validateSearch: searchSchema,
	beforeLoad: ({ context }) => redirectIfSignedIn(context.queryClient),
	component: SignInPage,
});

function SignInPage() {
	const { redirect } = Route.useSearch();
	return (
		<AuthLayout
			title="Log in to your account"
			headerAction={
				<Button variant="link" className="px-0" nativeButton={false} render={<Link to="/sign-up" />}>
					Create account
				</Button>
			}
		>
			<SignInForm redirectTo={redirect} />
		</AuthLayout>
	);
}
