import { Link } from "@tanstack/react-router";
import { ArrowLeftIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

/** matches the API's design name limit */
const MAX_NAME_LENGTH = 120;

type DesignEditorHeaderProps = {
	title: string;
	name: string;
	onNameChange: (name: string) => void;
	/** right-hand actions, e.g. a create button or the save status */
	children: ReactNode;
};

export function DesignEditorHeader({
	title,
	name,
	onNameChange,
	children,
}: DesignEditorHeaderProps) {
	const isNameMissing = name.trim() === "";

	return (
		<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
			<SidebarTrigger />
			<Separator orientation="vertical" className="h-4" />
			<Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/designs" />}>
				<ArrowLeftIcon /> Back
			</Button>
			<Separator orientation="vertical" className="h-4" />
			<span className="font-medium">{title}</span>
			<Input
				aria-label="Design name"
				aria-invalid={isNameMissing}
				placeholder="Design name"
				maxLength={MAX_NAME_LENGTH}
				value={name}
				onChange={(event) => onNameChange(event.target.value)}
				className="ml-auto w-72"
			/>
			{children}
		</header>
	);
}
