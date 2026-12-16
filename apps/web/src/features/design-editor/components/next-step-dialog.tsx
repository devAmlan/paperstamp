import { Link } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CertificateIllustration } from "@/features/design-editor/components/certificate-illustration";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

export function NextStepDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
				<motion.div
					className="grid md:grid-cols-2"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
				>
					<div className="flex flex-col items-start justify-center gap-4 p-10 py-16">
						<Badge variant="outline">Next Step</Badge>
						<DialogTitle className="text-2xl font-semibold">
							Create a <span className="rounded bg-primary/40 px-1">Certificate Template</span> now!
						</DialogTitle>
						<DialogDescription className="text-base leading-relaxed text-foreground/80">
							Publish your draft from Design Templates, then turn it into a{" "}
							<strong className="text-foreground">
								complete certificate by creating a Certificate Template
							</strong>{" "}
							— a reusable setup that includes name, description, and other details.
						</DialogDescription>
						<div className="flex flex-wrap gap-2">
							<Button nativeButton={false} render={<Link to="/certificate-templates/create" />}>Create Certificate Template</Button>
							<Button variant="outline" nativeButton={false} render={<Link to="/designs" />}>
								Not Now
							</Button>
						</div>
					</div>
					<div className="hidden items-center justify-center bg-primary/15 p-8 md:flex">
						<CertificateIllustration className="w-full max-w-sm" />
					</div>
				</motion.div>
			</DialogContent>
		</Dialog>
	);
}
