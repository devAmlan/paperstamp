import { z } from "zod";

const name = (label: string) =>
	z.string().trim().min(1, `${label} is required`).max(60, `${label} is too long`);

export const personalInfoSchema = z.object({
	firstName: name("First name"),
	lastName: name("Last name"),
});

export const emailSchema = z.object({
	email: z.email("Enter a valid email address").trim().toLowerCase(),
	currentPassword: z.string(),
});

/** setting a first password needs no current one; changing it does */
export function passwordSchema(requiresCurrent: boolean) {
	return z
		.object({
			currentPassword: requiresCurrent ? z.string().min(1, "Enter your current password") : z.string(),
			newPassword: z.string().min(8, "Use at least 8 characters").max(128, "Use at most 128 characters"),
			confirmPassword: z.string().min(1, "Confirm your new password"),
		})
		.refine((v) => v.newPassword === v.confirmPassword, {
			path: ["confirmPassword"],
			message: "Passwords don't match",
		})
		.refine((v) => !requiresCurrent || v.newPassword !== v.currentPassword, {
			path: ["newPassword"],
			message: "Choose a different password from your current one",
		});
}

export type PersonalInfoValues = z.infer<typeof personalInfoSchema>;
export type EmailValues = z.infer<typeof emailSchema>;
export type PasswordValues = z.infer<ReturnType<typeof passwordSchema>>;
