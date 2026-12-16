import { useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { apiFetch } from "@/lib/api-client";
import { sessionKeys, userSchema, workspaceSchema } from "@/lib/session";
import type { SignInValues, SignUpValues } from "@/features/auth/schemas";

const signUpResponseSchema = z.object({ user: userSchema, workspace: workspaceSchema });
const signInResponseSchema = z.object({ user: userSchema, workspaces: z.array(workspaceSchema) });

export function useSignUp() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (values: SignUpValues) =>
			apiFetch("/v1/auth/sign-up", { method: "POST", body: values, schema: signUpResponseSchema }),
		// drop the cached signed-out session so route guards fetch the new one
		onSuccess: () => queryClient.removeQueries({ queryKey: sessionKeys.all }),
	});
}

export function useSignIn() {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (values: SignInValues) =>
			apiFetch("/v1/auth/sign-in", { method: "POST", body: values, schema: signInResponseSchema }),
		// drop the cached signed-out session so route guards fetch the new one
		onSuccess: () => queryClient.removeQueries({ queryKey: sessionKeys.all }),
	});
}
