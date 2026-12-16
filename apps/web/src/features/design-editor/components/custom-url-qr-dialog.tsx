import { type FormEvent, type ReactElement, useState } from "react";
import { z } from "zod";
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

const urlSchema = z.url({ protocol: /^https?$/, error: "Enter a full link starting with https://" });

type CustomUrlQrDialogProps = { trigger: ReactElement; onAdd: (url: string) => void };

export function CustomUrlQrDialog({ trigger, onAdd }: CustomUrlQrDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const [url, setUrl] = useState("");
	const [error, setError] = useState<string | null>(null);

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		if (!open) {
			setUrl("");
			setError(null);
		}
	}

	function handleSubmit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const parsed = urlSchema.safeParse(url.trim());
		if (!parsed.success) {
			setError(parsed.error.issues[0]?.message ?? "Enter a valid link.");
			return;
		}
		onAdd(parsed.data);
		handleOpenChange(false);
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={trigger} />
			<DialogContent className="sm:max-w-md">
				<form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6">
					<div className="flex flex-col gap-2">
						<DialogTitle className="text-lg">Add a QR code</DialogTitle>
						<DialogDescription>Scanning it opens this link.</DialogDescription>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="qr-custom-url">Link</Label>
						<Input
							id="qr-custom-url"
							type="url"
							inputMode="url"
							placeholder="https://yourwebsite.com"
							value={url}
							onChange={(e) => {
								setUrl(e.target.value);
								setError(null);
							}}
							aria-invalid={error !== null}
							aria-describedby={error ? "qr-custom-url-error" : undefined}
						/>
						{error && (
							<p id="qr-custom-url-error" className="text-sm text-destructive">
								{error}
							</p>
						)}
					</div>
					<div className="flex justify-end gap-2">
						<DialogClose render={<Button variant="ghost" />}>Cancel</DialogClose>
						<Button type="submit" disabled={!url.trim()}>
							Add QR code
						</Button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
