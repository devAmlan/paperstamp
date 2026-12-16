import { useState } from "react";
import { toast } from "@/lib/toast";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { LoginProvider } from "@/features/account/current-user";
import { PasswordDialog } from "@/features/account/components/password-dialog";

const PROVIDERS: { id: LoginProvider; label: string }[] = [
	{ id: "google", label: "Google" },
];

type LoginMethodsProps = { hasPassword: boolean; connectedProviders: readonly LoginProvider[] };

// ponytail: local state stands in for the auth API (password and OAuth connect/disconnect)
export function LoginMethods(initial: LoginMethodsProps) {
	const [hasPassword, setHasPassword] = useState(initial.hasPassword);
	const [connected, setConnected] = useState<readonly LoginProvider[]>(initial.connectedProviders);
	const methodCount = connected.length + (hasPassword ? 1 : 0);

	function handleToggle(provider: LoginProvider, label: string) {
		if (connected.includes(provider)) {
			setConnected((prev) => prev.filter((p) => p !== provider));
			toast.success(`${label} disconnected`);
		} else {
			setConnected((prev) => [...prev, provider]);
			toast.success(`${label} connected`);
		}
	}

	return (
		<dl className="flex flex-col gap-6">
			<div className="flex flex-col gap-1">
				<dt className="font-medium">Password</dt>
				<dd className="flex items-start justify-between gap-6">
					<span className="max-w-md text-sm text-muted-foreground">
						{hasPassword
							? "You can sign in with your email and password."
							: "There is no password associated with this account as you've signed up using Google."}
					</span>
					<PasswordDialog hasPassword={hasPassword} onPasswordSet={() => setHasPassword(true)} />
				</dd>
			</div>
			{PROVIDERS.map(({ id, label }) => {
				const isConnected = connected.includes(id);
				// never remove the last way to sign in
				const isLastMethod = isConnected && methodCount === 1;
				return (
					<div key={id} className="flex flex-col gap-1">
						<dt className="flex items-center gap-2 font-medium">
							{label} {!isConnected && <Badge variant="secondary">Coming soon</Badge>}
						</dt>
						<dd className="flex items-start justify-between gap-6">
							<span className="text-sm text-muted-foreground">
								{isLastMethod
									? `Set a password before disconnecting ${label}.`
									: isConnected
										? `Connected. You can sign in with ${label}.`
										: "Not connected."}
							</span>
							<Button
								variant="link"
								className="h-auto px-0 normal-case"
								// connecting a provider isn't available yet
								disabled={!isConnected || isLastMethod}
								onClick={() => handleToggle(id, label)}
							>
								{isConnected ? "Disconnect" : "Connect"}
							</Button>
						</dd>
					</div>
				);
			})}
		</dl>
	);
}
