import type { ReactNode } from "react";
import logo from "@/assets/logo.svg";
import { AuthShowcase } from "@/features/auth/components/auth-showcase";

type AuthLayoutProps = {
	title: string;
	headerAction: ReactNode;
	children: ReactNode;
};

export function AuthLayout({ title, headerAction, children }: AuthLayoutProps) {
	return (
		<div className="grid min-h-svh lg:grid-cols-2">
			<main className="flex flex-col px-4 py-8 sm:px-8 lg:py-12">
				<div className="mx-auto flex w-full max-w-md flex-1 flex-col">
					<header className="flex items-center justify-between gap-4">
						<img src={logo} alt="Paperstamp" className="h-8 w-auto" />
						{headerAction}
					</header>
					<div className="flex flex-1 flex-col justify-center gap-8 py-12">
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
						{children}
					</div>
				</div>
			</main>
			<AuthShowcase />
		</div>
	);
}
