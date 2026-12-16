import { zodResolver } from "@hookform/resolvers/zod";
import { CheckIcon, CopyIcon, KeyRoundIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { LoadingButton } from "@/components/shared/loading-button";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
	ROLE_DESCRIPTIONS,
	ROLE_LABELS,
	TEAMMATE_ROLES,
	useTeamMutations,
} from "@/features/team/api/team";
import { isApiError } from "@/lib/api-client";

const teammateSchema = z.object({
	name: z.string().trim().min(1, "Enter their name").max(100, "Use at most 100 characters"),
	email: z.email("Enter a valid email").max(254),
	password: z.string().min(8, "Use at least 8 characters").max(128, "Use at most 128 characters"),
	role: z.enum(TEAMMATE_ROLES),
});
type TeammateValues = z.infer<typeof teammateSchema>;

// no look-alike characters (0/O, 1/l/I), so it's easy to read out or retype
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function generatePassword(length = 14): string {
	const bytes = crypto.getRandomValues(new Uint8Array(length));
	return Array.from(bytes, (b) => PASSWORD_ALPHABET[b % PASSWORD_ALPHABET.length]).join("");
}

type Added = { name: string; email: string; password: string; accountCreated: boolean };

/** Owner-only: creates a teammate's account (no email is sent) and shows the sign-in details to share. */
export function AddTeammateDialog({ workspaceId }: { workspaceId: string }) {
	const [isOpen, setIsOpen] = useState(false);
	const [added, setAdded] = useState<Added | null>(null);
	const [isCopied, setIsCopied] = useState(false);
	const { add } = useTeamMutations(workspaceId);
	const form = useForm<TeammateValues>({
		resolver: zodResolver(teammateSchema),
		defaultValues: { name: "", email: "", password: "", role: "admin" },
	});
	const { register, handleSubmit, control, setValue, reset, formState } = form;
	const { errors, isSubmitting } = formState;
	const role = useWatch({ control, name: "role" });

	function handleOpenChange(open: boolean) {
		if (isSubmitting) return;
		setIsOpen(open);
		if (!open) {
			reset();
			setAdded(null);
			setIsCopied(false);
			add.reset();
		}
	}

	const onSubmit = handleSubmit(async (values) => {
		try {
			const result = await add.mutateAsync(values);
			setAdded({
				name: result.member.name,
				email: result.member.email,
				password: values.password,
				accountCreated: result.accountCreated,
			});
		} catch {
			// shown below from add.error
		}
	});

	const signInUrl = `${window.location.origin}/sign-in`;
	const shareText = added
		? `You've been added to our Paperstamp workspace.\nSign in at ${signInUrl}\nEmail: ${added.email}\nPassword: ${added.password}`
		: "";

	async function handleCopy() {
		try {
			await navigator.clipboard.writeText(shareText);
			setIsCopied(true);
		} catch {
			setIsCopied(false);
		}
	}

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={<Button />}>
				<UserPlusIcon /> Add teammate
			</DialogTrigger>
			<DialogContent className="sm:max-w-lg">
				{added ? (
					<>
						<DialogHeader>
							<DialogTitle>{added.name} was added</DialogTitle>
							<DialogDescription>
								{added.accountCreated
									? "No email was sent. Share these sign-in details with them; they can change the password after signing in."
									: "They already had an account, so it was added to this workspace. They sign in with their existing password; it hasn't changed."}
							</DialogDescription>
						</DialogHeader>
						<div className="flex flex-col gap-3 px-8 pb-8">
							<dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2 rounded-lg border bg-muted/40 p-4 text-sm">
								<dt className="text-muted-foreground">Sign in at</dt>
								<dd className="break-all">{signInUrl}</dd>
								<dt className="text-muted-foreground">Email</dt>
								<dd className="break-all">{added.email}</dd>
								{added.accountCreated && (
									<>
										<dt className="text-muted-foreground">Password</dt>
										<dd className="font-mono break-all">{added.password}</dd>
									</>
								)}
							</dl>
							{added.accountCreated && (
								<p className="text-xs text-muted-foreground">
									This is the only time the password is shown. Copy it now.
								</p>
							)}
						</div>
						<DialogFooter>
							{added.accountCreated && (
								<Button variant="outline" onClick={() => void handleCopy()}>
									{isCopied ? <CheckIcon /> : <CopyIcon />} {isCopied ? "Copied" : "Copy sign-in details"}
								</Button>
							)}
							<DialogClose render={<Button />}>Done</DialogClose>
						</DialogFooter>
					</>
				) : (
					<form onSubmit={onSubmit} noValidate>
						<DialogHeader>
							<DialogTitle>Add a teammate</DialogTitle>
							<DialogDescription>
								We'll create their account. No invitation email is sent: you'll get their sign-in details to share.
							</DialogDescription>
						</DialogHeader>
						<FieldGroup className="px-8 pb-8">
							<Field>
								<FieldLabel htmlFor="teammate-name">Name</FieldLabel>
								<Input id="teammate-name" autoComplete="off" aria-invalid={!!errors.name} {...register("name")} />
								<FieldError errors={[errors.name]} />
							</Field>
							<Field>
								<FieldLabel htmlFor="teammate-email">Email</FieldLabel>
								<Input
									id="teammate-email"
									type="email"
									autoComplete="off"
									aria-invalid={!!errors.email}
									{...register("email")}
								/>
								<FieldDescription>They sign in with this email.</FieldDescription>
								<FieldError errors={[errors.email]} />
							</Field>
							<Field>
								<div className="flex items-center justify-between">
									<FieldLabel htmlFor="teammate-password">Password</FieldLabel>
									<Button
										type="button"
										variant="link"
										size="sm"
										className="h-auto p-0"
										onClick={() => setValue("password", generatePassword(), { shouldValidate: true })}
									>
										<KeyRoundIcon /> Generate
									</Button>
								</div>
								<PasswordInput
									id="teammate-password"
									autoComplete="new-password"
									aria-invalid={!!errors.password}
									{...register("password")}
								/>
								<FieldDescription>At least 8 characters. Not used if the email already has an account.</FieldDescription>
								<FieldError errors={[errors.password]} />
							</Field>
							<Field>
								<FieldLabel htmlFor="teammate-role">Role</FieldLabel>
								<Controller
									control={control}
									name="role"
									render={({ field }) => (
										<Select
											value={field.value}
											onValueChange={(v) => {
												const role = TEAMMATE_ROLES.find((r) => r === v);
												if (role) field.onChange(role);
											}}
										>
											<SelectTrigger id="teammate-role" className="w-full">
												<SelectValue>{ROLE_LABELS[field.value]}</SelectValue>
											</SelectTrigger>
											<SelectContent>
												{TEAMMATE_ROLES.map((role) => (
													<SelectItem key={role} value={role}>
														{ROLE_LABELS[role]}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								/>
								<FieldDescription>{ROLE_DESCRIPTIONS[role]}</FieldDescription>
							</Field>
							{add.isError && (
								<p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
									{isApiError(add.error) ? add.error.message : "Couldn't add the teammate. Please try again."}
								</p>
							)}
						</FieldGroup>
						<DialogFooter>
							<DialogClose render={<Button type="button" variant="outline" disabled={isSubmitting} />}>Cancel</DialogClose>
							<LoadingButton type="submit" isLoading={isSubmitting} loadingText="Adding…">
								Add teammate
							</LoadingButton>
						</DialogFooter>
					</form>
				)}
			</DialogContent>
		</Dialog>
	);
}
