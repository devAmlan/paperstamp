import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { SettingsSection } from "@/components/shared/settings-section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
	type ConfigurableRole,
	type PermissionKey,
	permissionSettingsQueryOptions,
	usePermissionMutations,
} from "@/features/permissions/api/permissions";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";

const ROLES: { role: ConfigurableRole; label: string }[] = [
	{ role: "admin", label: "Admin" },
	{ role: "member", label: "Member" },
];

/** Settings › Roles & Permissions (owner only): switch permissions on or off per role. */
export function RolePermissions() {
	const { activeWorkspace } = useSession();
	const isOwner = useCan()("member.manage");
	const settings = useQuery({ ...permissionSettingsQueryOptions(activeWorkspace.id), enabled: isOwner });
	const { setRole } = usePermissionMutations(activeWorkspace.id);

	function handleChange(role: ConfigurableRole, key: PermissionKey, allowed: boolean, label: string) {
		setRole.mutate(
			{ role, key, allowed },
			{
				onSuccess: () => toast.success(`${label} ${allowed ? "turned on" : "turned off"} for ${role}s`),
				onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't save. Please try again."),
			},
		);
	}

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto w-full max-w-4xl px-6 py-6 md:py-10">
				<SettingsSection
					title="Roles & Permissions"
					description="Choose what each role can do. The owner can always do everything. To make an exception for one person, use their row in Team Members."
				>
					{!isOwner ? (
						<p className="text-sm text-muted-foreground">Only the workspace owner can change permissions.</p>
					) : settings.isPending ? (
						<Skeleton className="h-24 rounded-md" aria-busy />
					) : settings.isError ? (
						<div role="alert" className="flex items-center gap-3 text-sm text-muted-foreground">
							Couldn't load permissions.
							<Button variant="outline" size="sm" onClick={() => void settings.refetch()}>
								Try again
							</Button>
						</div>
					) : (
						<div className="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader className="bg-muted/40">
									<TableRow>
										<TableHead className="px-4">Permission</TableHead>
										<TableHead className="px-4 text-center">Owner</TableHead>
										{ROLES.map(({ role, label }) => (
											<TableHead key={role} className="px-4 text-center">
												{label}
											</TableHead>
										))}
									</TableRow>
								</TableHeader>
								<TableBody>
									{settings.data.permissions.map((permission) => (
										<TableRow key={permission.key}>
											<TableCell className="px-4 whitespace-normal">
												<div className="flex flex-col">
													<span className="font-medium">{permission.label}</span>
													<span className="text-sm text-muted-foreground">{permission.description}</span>
												</div>
											</TableCell>
											<TableCell className="px-4 text-center">
												<Switch checked disabled aria-label={`${permission.label} for owner (always on)`} />
											</TableCell>
											{ROLES.map(({ role, label }) => (
												<TableCell key={role} className="px-4 text-center">
													<Switch
														checked={settings.data.roles[role][permission.key]}
														disabled={setRole.isPending}
														aria-label={`${permission.label} for ${label}`}
														onCheckedChange={(checked) =>
															handleChange(role, permission.key, checked, permission.label)
														}
													/>
												</TableCell>
											))}
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</SettingsSection>
			</div>
		</div>
	);
}
