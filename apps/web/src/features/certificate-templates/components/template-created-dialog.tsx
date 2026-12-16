import { Link, useNavigate } from "@tanstack/react-router";
import { CheckIcon, FileBadgeIcon, PlusIcon } from "lucide-react";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogTitle,
} from "@/components/ui/dialog";
import { IssueCertificatesDialog } from "@/features/certificate-templates/components/issue-certificates-dialog";
import { IssueIllustration } from "@/features/certificate-templates/components/issue-illustration";

/** `isFirst`: the workspace's first template, which gets an introduction to issuing */
export type CreatedTemplate = { id: string; name: string; isFirst: boolean };

type TemplateCreatedDialogProps = {
	/** the template just created; the dialog is open while set */
	template: CreatedTemplate | null;
};

export function TemplateCreatedDialog({ template }: TemplateCreatedDialogProps) {
	const navigate = useNavigate();

	return (
		<Dialog
			open={template !== null}
			// the template is saved, so leave the create form instead of reopening it
			onOpenChange={(open) => {
				if (!open) void navigate({ to: "/certificate-templates" });
			}}
		>
			{template?.isFirst ? (
				<FirstTemplateContent template={template} />
			) : (
				<DialogContent showCloseButton={false} className="gap-0 p-0 sm:max-w-md">
					<motion.div
						className="flex flex-col"
						initial={{ opacity: 0, y: 8 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 0.2, ease: "easeOut" }}
					>
						<div className="flex flex-col items-center gap-6 px-8 pt-10 pb-8 text-center">
							<motion.span
								className="flex size-14 items-center justify-center rounded-full bg-success/10 text-success ring-8 ring-success/5"
								initial={{ scale: 0.8, opacity: 0 }}
								animate={{ scale: 1, opacity: 1 }}
								transition={{ type: "spring", bounce: 0.3, duration: 0.4, delay: 0.1 }}
							>
								<CheckIcon className="size-7" strokeWidth={2.5} aria-hidden />
							</motion.span>
							<div className="flex flex-col gap-2">
								<DialogTitle>Certificate template created</DialogTitle>
								<DialogDescription>
									Reuse it whenever you issue certificates. Recipients see this name, so make sure it's
									clear.
								</DialogDescription>
							</div>
							{template && (
								<div className="flex w-full items-center gap-3 rounded-lg border bg-muted/40 px-4 py-3 text-left">
									<span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/30 text-primary">
										<FileBadgeIcon className="size-4" aria-hidden />
									</span>
									<span className="min-w-0 flex-1 truncate font-medium" title={template.name}>
										{template.name}
									</span>
								</div>
							)}
						</div>
						<DialogFooter>
							<Button variant="outline" nativeButton={false} render={<Link to="/certificate-templates" />}>
								View Templates
							</Button>
							{template && (
								<IssueCertificatesDialog
									defaultTemplateId={template.id}
									trigger={
										<Button>
											<PlusIcon /> Issue Certificates
										</Button>
									}
								/>
							)}
						</DialogFooter>
					</motion.div>
				</DialogContent>
			)}
		</Dialog>
	);
}

function FirstTemplateContent({ template }: { template: CreatedTemplate }) {
	return (
		<DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
			<motion.div
				className="grid md:grid-cols-2"
				initial={{ opacity: 0, y: 8 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.2, ease: "easeOut" }}
			>
				<div className="flex min-w-0 flex-col items-start justify-center gap-4 p-10 py-16">
					<Badge variant="outline">Next Step</Badge>
					<DialogTitle className="text-2xl font-semibold">
						Issue your first <span className="rounded bg-primary/40 px-1">Certificates</span> now!
					</DialogTitle>
					<DialogDescription className="max-w-full text-base leading-relaxed break-words text-foreground/80">
						<strong className="text-foreground">{template.name}</strong> is ready. Add your recipients, and each
						of them gets their own certificate.
					</DialogDescription>
					<div className="flex flex-wrap gap-2">
						<IssueCertificatesDialog
							defaultTemplateId={template.id}
							trigger={<Button>Issue Certificates</Button>}
						/>
						<Button variant="outline" nativeButton={false} render={<Link to="/certificate-templates" />}>
							Not Now
						</Button>
					</div>
				</div>
				<div className="hidden items-center justify-center bg-primary/15 p-8 md:flex">
					<IssueIllustration className="w-full max-w-sm" />
				</div>
			</motion.div>
		</DialogContent>
	);
}
