import { LoaderCircleIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { Button } from "@/components/ui/button";

type LoadingButtonProps = ComponentProps<typeof Button> & {
	isLoading: boolean;
	/** label while loading, e.g. "Signing in…" */
	loadingText: string;
};

/** a button that shows a spinner and stays disabled while its action runs */
export function LoadingButton({ isLoading, loadingText, disabled, children, ...props }: LoadingButtonProps) {
	return (
		<Button disabled={disabled || isLoading} aria-busy={isLoading} {...props}>
			{isLoading && <LoaderCircleIcon aria-hidden className="animate-spin" />}
			{isLoading ? loadingText : children}
		</Button>
	);
}
