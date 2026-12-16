import { PlusIcon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { type Attribute, customAttribute } from "@/features/design-editor/attributes";
import { cn } from "@/lib/utils";

const TYPES = ["text", "date", "email"] as const satisfies readonly Attribute["type"][];
const TYPE_LABELS: Record<Attribute["type"], string> = { text: "Text", date: "Date", email: "Email" };

type AddCustomAttributeDialogProps = {
	existing: readonly Attribute[];
	onCreate: (attribute: Attribute) => void;
};

export function AddCustomAttributeDialog({ existing, onCreate }: AddCustomAttributeDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [label, setLabel] = useState("");
	const [type, setType] = useState<Attribute["type"]>("text");
	const candidate = label.trim() ? customAttribute(label, type) : null;
	const error = !label.trim()
		? null
		: candidate?.placeholder === "[custom.]"
			? "Use at least one letter or number."
			: existing.some((a) => a.placeholder === candidate?.placeholder || a.label === candidate?.label)
				? "An attribute with this name already exists."
				: null;

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		if (!open) {
			setLabel("");
			setType("text");
		}
	}

	function handleSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		if (!candidate || error) return;
		onCreate(candidate);
		handleOpenChange(false);
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={<Button variant="outline" className="w-full" />}>
				<PlusIcon /> Add Custom Attribute
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
					<div className="flex flex-col gap-2">
						<DialogTitle className="text-lg">Add custom attribute</DialogTitle>
						<DialogDescription>
							A value you fill in per recipient when issuing, such as a course level or score.
						</DialogDescription>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="custom-attribute-name">Attribute name</Label>
						<Input
							id="custom-attribute-name"
							value={label}
							onChange={(e) => setLabel(e.target.value)}
							placeholder="e.g. Course Level"
							aria-invalid={error !== null}
							aria-describedby="custom-attribute-hint"
						/>
						<p
							id="custom-attribute-hint"
							className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}
						>
							{error ?? (candidate ? `Shown on the design as ${candidate.placeholder}` : " ")}
						</p>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="custom-attribute-type">Type</Label>
						<Select
							value={type}
							onValueChange={(v) => {
								const next = TYPES.find((t) => t === v);
								if (next) setType(next);
							}}
						>
							<SelectTrigger id="custom-attribute-type" className="w-full">
								<SelectValue>{TYPE_LABELS[type]}</SelectValue>
							</SelectTrigger>
							<SelectContent>
								{TYPES.map((t) => (
									<SelectItem key={t} value={t}>
										{TYPE_LABELS[t]}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
					<div className="flex justify-end gap-2">
						<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
						<Button type="submit" disabled={!candidate || error !== null}>
							Add and use
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
