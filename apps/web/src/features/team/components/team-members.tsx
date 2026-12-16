import { useQuery } from "@tanstack/react-query";
import { toast } from "@/lib/toast";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { SettingsSection } from "@/components/shared/settings-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
	type Member,
	membersQueryOptions,
	ROLE_LABELS,
	TEAMMATE_ROLES,
	type TeammateRole,
	useTeamMutations,
} from "@/features/team/api/team";
import { MemberExportSelect } from "@/features/permissions/components/member-export-select";
import { AddTeammateDialog } from "@/features/team/components/add-teammate-dialog";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/format-date";

/** Settings › Team Members: everyone in the workspace; owners add, re-role and remove teammates. */
export function TeamMembers() {
	const { activeWorkspace, user } = useSession();
	const members = useQuery(membersQueryOptions(activeWorkspace.id));
	const isOwner = useCan()("member.manage");

	return (
		<div className="min-h-0 flex-1 overflow-y-auto">
			<div className="mx-auto w-full max-w-4xl px-6 py-6 md:py-10">
				<SettingsSection
					title="Team Members"
					description={
						isOwner
							? "Add teammates and choose what they can do. Certificates issued by admins and members wait for your approval."
							: "People in this workspace. Only the owner can add or remove teammates."
					}
				>
					{isOwner && (
						<div>
							<AddTeammateDialog workspaceId={activeWorkspace.id} />
						</div>
					)}
					{members.isPending ? (
						<div className="flex flex-col gap-2" aria-busy>
							<Skeleton className="h-12 rounded-md" />
							<Skeleton className="h-12 rounded-md" />
						</div>
					) : members.isError ? (
						<div role="alert" className="flex items-center gap-3 text-sm text-muted-foreground">
							Couldn't load the team.
							<Button variant="outline" size="sm" onClick={() => void members.refetch()}>
								Try again
							</Button>
						</div>
					) : (
						<div className="overflow-hidden rounded-lg border">
							<Table>
								<TableHeader className="bg-muted/40">
									<TableRow>
										<TableHead className="px-4">Name</TableHead>
										<TableHead className="px-4">Role</TableHead>
										<TableHead className="px-4">Joined</TableHead>
										{isOwner && <TableHead className="px-4">Export</TableHead>}
										{isOwner && <TableHead className="w-24 px-4">
											<span className="sr-only">Actions</span>
										</TableHead>}
									</TableRow>
								</TableHeader>
								<TableBody>
									{members.data.data.map((m) => (
										<MemberRow
											key={m.userId}
											member={m}
											isSelf={m.userId === user.id}
											canManage={isOwner}
											workspaceId={activeWorkspace.id}
										/>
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

type MemberRowProps = { member: Member; isSelf: boolean; canManage: boolean; workspaceId: string };

function MemberRow({ member, isSelf, canManage, workspaceId }: MemberRowProps) {
	const { changeRole, remove } = useTeamMutations(workspaceId);
	const isEditable = canManage && !isSelf && member.role !== "owner";

	function handleRoleChange(role: TeammateRole) {
		changeRole.mutate(
			{ userId: member.userId, role },
			{
				onSuccess: () => toast.success(`${member.name} is now ${ROLE_LABELS[role].toLowerCase()}`),
				onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't change the role. Please try again."),
			},
		);
	}

	function handleRemove() {
		remove.mutate(member.userId, {
			onSuccess: () => toast.success(`${member.name} was removed`),
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't remove them. Please try again."),
		});
	}

	return (
		<TableRow>
			<TableCell className="px-4">
				<div className="flex flex-col">
					<span className="font-medium">
						{member.name}
						{isSelf && <span className="ml-1.5 text-muted-foreground font-normal">(you)</span>}
					</span>
					<span className="text-sm text-muted-foreground">{member.email}</span>
				</div>
			</TableCell>
			<TableCell className="px-4">
				{isEditable && member.role !== "owner" ? (
					<Select
						value={member.role}
						onValueChange={(v) => {
							const role = TEAMMATE_ROLES.find((r) => r === v);
							if (role && role !== member.role) handleRoleChange(role);
						}}
					>
						<SelectTrigger
							aria-label={`Role for ${member.name}`}
							className="w-32"
							disabled={changeRole.isPending}
						>
							<SelectValue>{ROLE_LABELS[member.role]}</SelectValue>
						</SelectTrigger>
						<SelectContent>
							{TEAMMATE_ROLES.map((role) => (
								<SelectItem key={role} value={role}>
									{ROLE_LABELS[role]}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				) : (
					<Badge variant={member.role === "owner" ? "default" : "secondary"}>{ROLE_LABELS[member.role]}</Badge>
				)}
			</TableCell>
			<TableCell className="px-4 text-sm text-muted-foreground">{formatDate(member.joinedAt)}</TableCell>
			{canManage && (
				<TableCell className="px-4">
					<MemberExportSelect workspaceId={workspaceId} member={member} />
				</TableCell>
			)}
			{canManage && (
				<TableCell className="px-4 text-right">
					{isEditable && (
						<ConfirmDeleteDialog
							title={`Remove ${member.name}?`}
							description="They lose access to this workspace. Their account, and the designs and certificates they created, stay."
							onConfirm={handleRemove}
							trigger={
								<Button variant="link" className="px-0 text-destructive" disabled={remove.isPending}>
									Remove
								</Button>
							}
						/>
					)}
				</TableCell>
			)}
		</TableRow>
	);
}
