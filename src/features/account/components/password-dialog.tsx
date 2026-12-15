import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PasswordForm } from "@/features/account/components/password-form";

type PasswordDialogProps = { hasPassword: boolean; onPasswordSet: () => void };

export function PasswordDialog({ hasPassword, onPasswordSet }: PasswordDialogProps) {
	const [isOpen, setIsOpen] = useState(false);
	const title = hasPassword ? "Change Password" : "Set Password";

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={<Button variant="link" className="h-auto px-0 normal-case" />}>{title}</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<div className="flex flex-col gap-5 p-6">
					<div className="flex flex-col gap-2">
						<DialogTitle className="text-lg">{title}</DialogTitle>
						<DialogDescription>
							{hasPassword
								? "Changing your password signs you out everywhere, including here. You'll sign in again with the new password."
								: "Add a password so you can also sign in with your email."}
						</DialogDescription>
					</div>
					<PasswordForm
						hasPassword={hasPassword}
						onDone={() => {
							setIsOpen(false);
							onPasswordSet();
						}}
					/>
				</div>
			</DialogContent>
		</Dialog>
	);
}
