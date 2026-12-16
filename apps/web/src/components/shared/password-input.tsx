import { EyeIcon, EyeOffIcon } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type">;

export function PasswordInput({ className, ...props }: PasswordInputProps) {
	const [isVisible, setIsVisible] = useState(false);
	return (
		<div className="relative">
			<Input type={isVisible ? "text" : "password"} className={cn("pr-10", className)} {...props} />
			<button
				type="button"
				onClick={() => setIsVisible((v) => !v)}
				aria-label={isVisible ? "Hide password" : "Show password"}
				aria-pressed={isVisible}
				className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4"
			>
				{isVisible ? <EyeOffIcon /> : <EyeIcon />}
			</button>
		</div>
	);
}
