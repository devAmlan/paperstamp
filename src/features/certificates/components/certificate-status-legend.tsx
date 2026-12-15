import { HelpPopover } from "@/components/shared/help-popover";
import { STATE, STATUS_STEPS } from "@/features/certificates/certificate-status-config";
import type { LucideIcon } from "lucide-react";
import type { CertificateState } from "@/lib/certificate-types";
import { cn } from "@/lib/utils";

type LegendItemProps = { icon: LucideIcon; iconClassName: string; label: string; text: string };

/** what each state means, in the order a certificate moves through them */
const STATE_HELP: { state: CertificateState; text: string }[] = [
	{ state: "draft", text: "Not issued yet; continue the draft." },
	{ state: "scheduled", text: "Issues on its scheduled date." },
	{ state: "pending_approval", text: "Waiting for the owner." },
	{ state: "rejected", text: "Turned down; hover for the reason." },
	{ state: "issued", text: "Live and verifiable." },
	{ state: "expired", text: "Past its expiry; no longer valid." },
];

const STEP_HELP: Record<(typeof STATUS_STEPS)[number]["key"], string> = {
	isViewed: "Recipient opened it.",
	isShared: "Recipient shared it.",
	isAddedToProfile: "Recipient added it to their profile.",
};

function LegendItem({ icon: Icon, iconClassName, label, text }: LegendItemProps) {
	return (
		<li className="flex items-start gap-3">
			<span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
				<Icon aria-hidden className={cn("size-4", iconClassName)} />
			</span>
			<span className="flex min-w-0 flex-col">
				<span className="font-medium leading-5">{label}</span>
				<span className="text-xs text-muted-foreground">{text}</span>
			</span>
		</li>
	);
}

function SectionLabel({ children }: { children: string }) {
	return <p className="text-xs font-medium text-muted-foreground">{children}</p>;
}

/** The "?" next to the Status heading: what the first icon and the grey/coloured icons mean. */
export function CertificateStatusLegend() {
	return (
		<HelpPopover title="Status icons" contentClassName="w-[26rem]">
			<div className="flex flex-col gap-2">
				<SectionLabel>Certificate status · first icon</SectionLabel>
				<ul className="grid grid-cols-2 gap-x-4 gap-y-3">
					{STATE_HELP.map(({ state, text }) => (
						<LegendItem
							key={state}
							icon={STATE[state].icon}
							iconClassName={STATE[state].className}
							label={STATE[state].label}
							text={text}
						/>
					))}
				</ul>
			</div>
			<div className="flex flex-col gap-2 border-t pt-3">
				<SectionLabel>Recipient activity · coloured once it happens</SectionLabel>
				<ul className="grid grid-cols-2 gap-x-4 gap-y-3">
					{STATUS_STEPS.map(({ key, done, icon }) => (
						<LegendItem key={key} icon={icon} iconClassName="text-primary" label={done} text={STEP_HELP[key]} />
					))}
				</ul>
			</div>
		</HelpPopover>
	);
}
