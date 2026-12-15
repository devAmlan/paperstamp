import { createFileRoute, redirect } from "@tanstack/react-router";

/** no home page: always on to sign-in, which sends signed-in users to the dashboard */
export const Route = createFileRoute("/")({
	beforeLoad: () => {
		throw redirect({ to: "/sign-in", replace: true });
	},
});
