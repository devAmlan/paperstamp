import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { permissionSettingsQueryOptions, usePermissionMutations } from "@/features/permissions/api/permissions";
import { isApiError } from "@/lib/api-client";

const KEY = "certificate.export";

type Choice = "role" | "allowed" | "blocked";

type MemberExportSelectProps = {
	workspaceId: string;
	member: { userId: string; name: string; role: "owner" | "admin" | "member" | "designer" };
};

/** Owner-only: one person's export exception (follow their role, always allow, or block). */
export function MemberExportSelect({ workspaceId, member }: MemberExportSelectProps) {
	const settings = useQuery(permissionSettingsQueryOptions(workspaceId));
	const { setMember } = usePermissionMutations(workspaceId);

	if (member.role === "owner") return <span className="text-sm text-muted-foreground">Always</span>;
	if (member.role === "designer") return <span className="text-sm text-muted-foreground">Never</span>;
	if (!settings.data) return null;

	const roleDefault = settings.data.roles[member.role][KEY];
	const override = settings.data.members.find((m) => m.userId === member.userId)?.overrides[KEY];
	const value: Choice = override === undefined ? "role" : override ? "allowed" : "blocked";
	const labels: Record<Choice, string> = {
		role: `Role default (${roleDefault ? "on" : "off"})`,
		allowed: "Allowed",
		blocked: "Blocked",
	};

	function handleChange(next: Choice) {
		const allowed = next === "role" ? null : next === "allowed";
		setMember.mutate(
			{ userId: member.userId, key: KEY, allowed },
			{
				onSuccess: () => toast.success(`Export for ${member.name}: ${labels[next].toLowerCase()}`),
				onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't save. Please try again."),
			},
		);
	}

	return (
		<Select
			value={value}
			onValueChange={(v) => {
				if (v === "role" || v === "allowed" || v === "blocked") handleChange(v);
			}}
		>
			<SelectTrigger aria-label={`Export for ${member.name}`} className="w-44" disabled={setMember.isPending}>
				<SelectValue>{labels[value]}</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{(["role", "allowed", "blocked"] as const).map((choice) => (
					<SelectItem key={choice} value={choice}>
						{labels[choice]}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
