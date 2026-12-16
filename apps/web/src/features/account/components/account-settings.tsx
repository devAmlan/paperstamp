import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmailForm } from "@/features/account/components/email-form";
import { LoginMethods } from "@/features/account/components/login-methods";
import { PersonalInfoForm } from "@/features/account/components/personal-info-form";
import { SettingsSection } from "@/components/shared/settings-section";
import { LOGIN_METHODS } from "@/features/account/current-user";
import { useSession } from "@/hooks/use-session";

export function AccountSettings() {
	const { user } = useSession();
	const [firstName = "", ...rest] = user.name.trim().split(/\s+/);
	const lastName = rest.join(" ");
	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto w-full max-w-3xl px-6 py-6 md:py-10">
				<SettingsSection title="Personal Information">
					<PersonalInfoForm
						defaultValues={{ firstName, lastName }}
					/>
				</SettingsSection>
				<SettingsSection title="Email">
					<EmailForm email={user.email} hasPassword={LOGIN_METHODS.hasPassword} />
				</SettingsSection>
				<SettingsSection title="Login Methods">
					<LoginMethods
						hasPassword={LOGIN_METHODS.hasPassword}
						connectedProviders={LOGIN_METHODS.connectedProviders}
					/>
				</SettingsSection>
				<SettingsSection title="Multi-Factor Authentication">
					<div className="flex items-start justify-between gap-6">
						<div className="flex flex-col gap-1">
							<span className="flex items-center gap-2 font-medium">
								Authenticator app <Badge variant="secondary">Coming soon</Badge>
							</span>
							<span className="max-w-md text-sm text-muted-foreground">
								Ask for a code from an authenticator app each time you sign in.
							</span>
						</div>
						<Button variant="link" className="h-auto px-0 normal-case" disabled>
							Set Up
						</Button>
					</div>
				</SettingsSection>
			</div>
		</div>
	);
}
