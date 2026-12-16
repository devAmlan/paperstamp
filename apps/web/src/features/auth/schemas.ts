import { z } from "zod";

const email = z.email("Enter a valid email address").trim().toLowerCase();

export const signInSchema = z.object({
	email,
	password: z.string().min(1, "Password is required"),
});

export const signUpSchema = z.object({
	name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
	email,
	password: z
		.string()
		.min(8, "Use at least 8 characters")
		.max(128, "Use at most 128 characters"),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
