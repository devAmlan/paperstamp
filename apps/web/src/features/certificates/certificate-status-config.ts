import {
	AwardIcon,
	CalendarClockIcon,
	CalendarXIcon,
	ClockIcon,
	EyeIcon,
	FileCheckIcon,
	FilePenIcon,
	FileXIcon,
	type LucideIcon,
	Share2Icon,
} from "lucide-react";
import type { CertificateState } from "@/lib/certificate-types";

/** how each certificate state is drawn (also used by the Status legend) */
export const STATE: Record<CertificateState, { label: string; icon: LucideIcon; className: string }> = {
	draft: { label: "Draft", icon: FilePenIcon, className: "text-muted-foreground" },
	scheduled: { label: "Scheduled", icon: CalendarClockIcon, className: "text-muted-foreground" },
	pending_approval: { label: "Pending approval", icon: ClockIcon, className: "text-warning" },
	rejected: { label: "Rejected", icon: FileXIcon, className: "text-destructive" },
	issued: { label: "Issued", icon: FileCheckIcon, className: "text-success" },
	expired: { label: "Expired", icon: CalendarXIcon, className: "text-muted-foreground" },
};

/** recipient engagement icons, coloured once done (also used by the Status legend) */
export const STATUS_STEPS = [
	// v2 (email): { key: "isEmailed", done: "Email sent", notDone: "Email not sent", icon: MailIcon },
	{ key: "isViewed", done: "Viewed", notDone: "Viewed — not yet", icon: EyeIcon },
	{ key: "isShared", done: "Shared", notDone: "Shared — not yet", icon: Share2Icon },
	{
		key: "isAddedToProfile",
		done: "Added to profile",
		notDone: "Added to profile — not yet",
		icon: AwardIcon,
	},
] as const;
