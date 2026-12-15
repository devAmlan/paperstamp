import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { type FormEvent, useState } from "react";
import { toast } from "@/lib/toast";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CertificateTable, toIssuedCertificate } from "@/features/certificates";
import { useDeleteRecipients, useRenameRecipient } from "@/features/recipients/api/recipient-mutations";
import {
	recipientActivityQueryOptions,
	recipientCertificatesQueryOptions,
} from "@/features/recipients/api/recipient-queries";
import type { Recipient } from "@/features/recipients/schemas";
import { useCan } from "@/hooks/use-can";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { formatDate } from "@/lib/format-date";

const DATE_TIME = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short" });

/** A recipient's profile: stats, rename/delete, and their certificates and activity. */
export function RecipientDetail({ recipient }: { recipient: Recipient }) {
	const { activeWorkspace } = useSession();
	const can = useCan();
	const canManage = can("recipient.edit") && can("recipient.delete");
	const deleteRecipients = useDeleteRecipients(activeWorkspace.id);
	const navigate = useNavigate();

	function handleDelete() {
		deleteRecipients.mutate([recipient.id], {
			onSuccess: () => {
				toast.success(`${recipient.name} deleted`);
				void navigate({ to: "/recipients", replace: true });
			},
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't delete the recipient. Please try again."),
		});
	}

	return (
		<>
			<header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
				<SidebarTrigger />
				<Separator orientation="vertical" className="h-4" />
				<Button variant="ghost" size="sm" nativeButton={false} render={<Link to="/recipients" />}>
					<ArrowLeftIcon /> Back
				</Button>
				<Separator orientation="vertical" className="h-4" />
				<h1 className="min-w-0 truncate font-medium font-sans text-base">{recipient.name}</h1>
				{canManage && (
					<div className="ml-auto flex items-center gap-2">
						<RenameRecipientDialog recipient={recipient} />
						<ConfirmDeleteDialog
							title="Delete this recipient?"
							description={`${recipient.certificateCount === 1 ? "Their certificate" : `All ${recipient.certificateCount} of their certificates`} will be deleted too and the verification pages stop working. Deleted certificates still count toward your plan's usage. This can't be undone.`}
							onConfirm={handleDelete}
							trigger={
								<Button variant="outline" size="sm" disabled={deleteRecipients.isPending}>
									<Trash2Icon /> <span className="hidden sm:inline">Delete</span>
								</Button>
							}
						/>
					</div>
				)}
			</header>
			<div className="min-h-0 flex-1 overflow-y-auto">
				<div className="flex flex-col gap-6 p-6">
					<div className="flex flex-col gap-1">
						<h2 className="text-xl font-semibold">{recipient.name}</h2>
						<p className="text-sm text-muted-foreground">{recipient.email}</p>
					</div>
					<div className="grid gap-3 sm:grid-cols-3">
						<Stat label="Certificates" value={String(recipient.certificateCount)} />
						<Stat label="Last certified" value={formatDate(recipient.lastCertifiedAt ?? undefined)} />
						<Stat label="Added" value={formatDate(recipient.createdAt)} />
					</div>
					<Tabs defaultValue="certificates" className="gap-0">
						<TabsList variant="line" className="w-full justify-start gap-6 border-b">
							<TabsTrigger value="certificates" className="flex-none">
								Certificates
							</TabsTrigger>
							<TabsTrigger value="activity" className="flex-none">
								Activity
							</TabsTrigger>
						</TabsList>
						<TabsContent value="certificates" className="-mx-6">
							<RecipientCertificates recipientId={recipient.id} />
						</TabsContent>
						<TabsContent value="activity" className="pt-6">
							<RecipientActivityTable recipientId={recipient.id} />
						</TabsContent>
					</Tabs>
				</div>
			</div>
		</>
	);
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<Card className="gap-1 px-4 py-3">
			<span className="text-sm text-muted-foreground">{label}</span>
			<span className="text-lg font-semibold tabular-nums">{value}</span>
		</Card>
	);
}

function LoadError({ what, onRetry }: { what: string; onRetry: () => void }) {
	return (
		<div role="alert" className="flex items-center gap-3 p-6 text-sm text-muted-foreground">
			Couldn't load {what}.
			<Button variant="outline" size="sm" onClick={onRetry}>
				Try again
			</Button>
		</div>
	);
}

function RecipientCertificates({ recipientId }: { recipientId: string }) {
	const { activeWorkspace } = useSession();
	const certificates = useQuery(recipientCertificatesQueryOptions(activeWorkspace.id, recipientId));
	if (certificates.isPending) return <Skeleton className="m-6 h-40 rounded-xl" />;
	if (certificates.isError) return <LoadError what="their certificates" onRetry={() => void certificates.refetch()} />;
	if (certificates.data.data.length === 0) {
		return <p className="p-6 text-sm text-muted-foreground">They have no certificates.</p>;
	}
	return <CertificateTable certificates={certificates.data.data.map(toIssuedCertificate)} />;
}

function RecipientActivityTable({ recipientId }: { recipientId: string }) {
	const { activeWorkspace } = useSession();
	const activity = useQuery(recipientActivityQueryOptions(activeWorkspace.id, recipientId));
	if (activity.isPending) return <Skeleton className="h-40 rounded-xl" />;
	if (activity.isError) return <LoadError what="their activity" onRetry={() => void activity.refetch()} />;
	if (activity.data.data.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				No activity yet. Downloads from their verification page show up here.
			</p>
		);
	}
	return (
		<Card className="py-0">
			<Table>
				<TableHeader className="bg-muted/40">
					<TableRow>
						<TableHead className="px-4">Activity</TableHead>
						<TableHead className="px-4">Certificate</TableHead>
						<TableHead className="px-4">When</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{activity.data.data.map((item) => (
						<TableRow key={item.id}>
							<TableCell className="px-4">
								Downloaded {item.format ? item.format.toUpperCase() : "file"}
							</TableCell>
							<TableCell className="px-4">
								<Link
									to="/certificates/$certificateId"
									params={{ certificateId: item.certificate.id }}
									className="hover:underline"
								>
									{item.certificate.certificateTemplateName}
								</Link>
							</TableCell>
							<TableCell className="px-4 text-muted-foreground">{DATE_TIME.format(item.occurredAt)}</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</Card>
	);
}

function RenameRecipientDialog({ recipient }: { recipient: Recipient }) {
	const { activeWorkspace } = useSession();
	const rename = useRenameRecipient(activeWorkspace.id, recipient.id);
	const [isOpen, setIsOpen] = useState(false);
	const [name, setName] = useState(recipient.name);
	const trimmed = name.trim();

	function handleSubmit(event: FormEvent) {
		event.preventDefault();
		if (!trimmed) return;
		rename.mutate(trimmed, {
			onSuccess: () => {
				toast.success("Recipient renamed");
				setIsOpen(false);
			},
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't rename. Please try again."),
		});
	}

	return (
		<Dialog
			open={isOpen}
			onOpenChange={(open) => {
				setIsOpen(open);
				if (open) setName(recipient.name);
			}}
		>
			<DialogTrigger render={<Button variant="outline" size="sm" />}>
				<PencilIcon /> <span className="hidden sm:inline">Rename</span>
			</DialogTrigger>
			<DialogContent className="sm:max-w-md">
				<form onSubmit={handleSubmit} className="flex flex-col gap-5 p-6">
					<div className="flex flex-col gap-2">
						<DialogTitle className="text-lg">Rename recipient</DialogTitle>
						<DialogDescription>
							Names already printed on issued certificates don't change. The email can't be changed.
						</DialogDescription>
					</div>
					<Field>
						<FieldLabel htmlFor="recipient-name">Name</FieldLabel>
						<Input
							id="recipient-name"
							value={name}
							maxLength={200}
							autoFocus
							onChange={(e) => setName(e.target.value)}
						/>
					</Field>
					<Button type="submit" disabled={!trimmed || trimmed === recipient.name || rename.isPending}>
						{rename.isPending ? "Saving…" : "Save"}
					</Button>
				</form>
			</DialogContent>
		</Dialog>
	);
}
