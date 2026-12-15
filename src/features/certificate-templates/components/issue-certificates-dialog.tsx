import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { toast } from "@/lib/toast";
import { type ComponentType, type ReactElement, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ManualRecipientsPreview } from "@/components/shared/manual-recipients-preview";
import { SpreadsheetUploadPreview } from "@/components/shared/spreadsheet-upload-preview";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { templateListQueryOptions } from "@/features/certificate-templates/api/template-queries";
import type { TemplateListParams } from "@/features/certificate-templates/list-search";
import { useStartIssuance } from "@/features/certificates";
import { LoadingButton } from "@/components/shared/loading-button";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { cn } from "@/lib/utils";

type Method = "manual" | "spreadsheet";

/** Every template the picker can offer, alphabetically (100 is the API's largest page). */
const PICKER_PARAMS: TemplateListParams = { limit: 100, offset: 0, sort: "name" };

const METHODS: { value: Method; label: string; badge?: string; Preview: ComponentType<{ className?: string }> }[] = [
	{
		value: "manual",
		label: "Add recipients manually",
		badge: "Ideal for quick start",
		Preview: ManualRecipientsPreview,
	},
	{ value: "spreadsheet", label: "Upload via spreadsheet", Preview: SpreadsheetUploadPreview },
];

type IssueCertificatesDialogProps = {
	trigger: ReactElement;
	/** pre-selects this template, e.g. when issuing from its row */
	defaultTemplateId?: string;
};

export function IssueCertificatesDialog({ trigger, defaultTemplateId }: IssueCertificatesDialogProps) {
	const { activeWorkspace } = useSession();
	const [isOpen, setIsOpen] = useState(false);
	const [method, setMethod] = useState<Method>("manual");
	const [selectedTemplateId, setSelectedTemplateId] = useState<string>();
	const [consent, setConsent] = useState(false);
	const templateList = useQuery({
		...templateListQueryOptions(activeWorkspace.id, PICKER_PARAMS),
		enabled: isOpen,
	});
	const templates = templateList.data?.data ?? [];
	// only pre-select when opened for a specific template; otherwise the user picks one
	const templateId = selectedTemplateId ?? defaultTemplateId;
	const canContinue = consent && templateId !== undefined;
	const navigate = useNavigate();
	const startIssuance = useStartIssuance(activeWorkspace.id);

	function handleStartManual() {
		if (!templateId || !consent) return;
		startIssuance.mutate(
			{ certificateTemplateId: templateId, method: "manual", hasConsent: true },
			{
				onSuccess: (issuance) => {
					setIsOpen(false);
					void navigate({ to: "/certificates/issuance/$issuanceId", params: { issuanceId: issuance.id } });
				},
				onError: (error) => {
					toast.error(isApiError(error) ? error.message : "Couldn't start issuing. Please try again.");
				},
			},
		);
	}

	return (
		<Dialog open={isOpen} onOpenChange={setIsOpen}>
			<DialogTrigger render={trigger} />
			<DialogContent className="gap-0 p-0 sm:max-w-2xl">
				<motion.div
					className="flex flex-col"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
				>
					<div className="flex flex-col gap-5 p-6">
					<DialogHeader className="items-start p-0 text-left">
						<DialogTitle className="text-xl">Select a certificate template &amp; add recipients</DialogTitle>
					</DialogHeader>
					<RadioGroup
						value={method}
						onValueChange={(v) => setMethod(v as Method)}
						className="grid grid-cols-2 gap-4"
					>
						{METHODS.map((m) => (
							<Label
								key={m.value}
								className={cn(
									"relative flex cursor-pointer flex-col overflow-hidden rounded-xl border transition-colors",
									method === m.value ? "border-primary" : "hover:border-primary/40",
								)}
							>
								<m.Preview className="aspect-[16/9] w-full overflow-hidden" />
								{m.badge && (
									<Badge className="absolute top-3 left-0 rounded-l-none rounded-r-md">{m.badge}</Badge>
								)}
								<span className="flex items-center gap-3 p-4 font-normal">
									<RadioGroupItem value={m.value} />
									{m.label}
								</span>
							</Label>
						))}
					</RadioGroup>
					<div className="flex flex-col gap-2">
						<Label htmlFor="certificate-template-name">Certificate Template Name</Label>
						<TemplatePicker
							templates={templates}
							value={templateId}
							onValueChange={setSelectedTemplateId}
							isPending={templateList.isPending}
							isError={templateList.isError}
							onRetry={() => void templateList.refetch()}
						/>
					</div>
					<Label className="font-normal">
						<Checkbox checked={consent} onCheckedChange={(c) => setConsent(c === true)} />
						I have the right to use the personal data of these recipients
					</Label>
					</div>
					<DialogFooter>
						<DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
						{method === "manual" ? (
							<LoadingButton
								isLoading={startIssuance.isPending}
								loadingText="Starting…"
								disabled={!canContinue}
								onClick={handleStartManual}
							>
								Add Recipients
							</LoadingButton>
						) : (
							<DialogClose
								render={
									// a link can't be disabled, so only render it once consent is given
									canContinue ? (
										<Button
											nativeButton={false}
											render={<Link to="/certificates/issuance" search={{ templateId }} />}
										/>
									) : (
										<Button disabled />
									)
								}
							>
								Add Recipients
							</DialogClose>
						)}
					</DialogFooter>
				</motion.div>
			</DialogContent>
		</Dialog>
	);
}

type TemplatePickerProps = {
	templates: { id: string; name: string }[];
	value: string | undefined;
	onValueChange: (id: string) => void;
	isPending: boolean;
	isError: boolean;
	onRetry: () => void;
};

function TemplatePicker({ templates, value, onValueChange, isPending, isError, onRetry }: TemplatePickerProps) {
	if (isPending) return <Skeleton className="h-9 w-full" aria-label="Loading certificate templates" />;
	if (isError) {
		return (
			<div role="alert" className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
				<span className="text-muted-foreground">Couldn't load your certificate templates.</span>
				<Button variant="outline" size="sm" onClick={onRetry}>
					Try again
				</Button>
			</div>
		);
	}
	if (templates.length === 0) {
		return (
			<div className="flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm">
				<span className="text-muted-foreground">You don't have any certificate templates yet.</span>
				<DialogClose
					render={
						<Button variant="outline" size="sm" nativeButton={false} render={<Link to="/certificate-templates/create" />} />
					}
				>
					Create one
				</DialogClose>
			</div>
		);
	}
	return (
		<Select value={value ?? null} onValueChange={(next) => next && onValueChange(next)}>
			<SelectTrigger id="certificate-template-name" className="w-full">
				<SelectValue>
					{templates.find((t) => t.id === value)?.name ?? (
						<span className="text-muted-foreground">Select a certificate template</span>
					)}
				</SelectValue>
			</SelectTrigger>
			<SelectContent>
				{templates.map((t) => (
					<SelectItem key={t.id} value={t.id}>
						{t.name}
					</SelectItem>
				))}
			</SelectContent>
		</Select>
	);
}
