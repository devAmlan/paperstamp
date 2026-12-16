import { motion } from "motion/react";
import type { ReactNode } from "react";
import logo from "@/assets/logo.svg";
import { ONBOARDING_STEPS, type OnboardingStep } from "@/features/onboarding/schemas";
import { cn } from "@/lib/utils";

type OnboardingLayoutProps = {
	step: OnboardingStep;
	title: string;
	description: string;
	headerAction?: ReactNode;
	children: ReactNode;
};

export function OnboardingLayout({
	step,
	title,
	description,
	headerAction,
	children,
}: OnboardingLayoutProps) {
	const stepNumber = ONBOARDING_STEPS.indexOf(step) + 1;

	return (
		<div className="flex min-h-svh flex-col bg-background px-4 py-8 sm:px-8 lg:py-12">
			<header className="mx-auto flex w-full max-w-lg items-center justify-between gap-4">
				<img src={logo} alt="Paperstamp" className="h-8 w-auto" />
				{headerAction}
			</header>
			<main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center gap-8 py-12">
				<div className="flex flex-col gap-3">
					<p className="text-sm text-muted-foreground">
						Step {stepNumber} of {ONBOARDING_STEPS.length}
					</p>
					<ol className="flex gap-2" aria-label="Onboarding progress">
						{ONBOARDING_STEPS.map((item, index) => (
							<li
								key={item}
								aria-current={item === step ? "step" : undefined}
								className={cn(
									"h-1.5 flex-1 rounded-full bg-muted transition-colors duration-300",
									index < stepNumber && "bg-primary-strong",
								)}
							/>
						))}
					</ol>
				</div>
				{/* keyed by step so each step eases in */}
				<motion.div
					key={step}
					className="flex flex-col gap-8"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
				>
					<div className="flex flex-col gap-2">
						<h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
						<p className="text-muted-foreground">{description}</p>
					</div>
					{children}
				</motion.div>
			</main>
		</div>
	);
}
