import { CircleCheckIcon, InfoIcon, OctagonXIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { dismissToast, type ToastItem, type ToastType } from "@/lib/toast";
import { cn } from "@/lib/utils";

const ICONS: Record<ToastType, { icon: typeof InfoIcon; className: string }> = {
	success: { icon: CircleCheckIcon, className: "text-success" },
	error: { icon: OctagonXIcon, className: "text-destructive" },
	info: { icon: InfoIcon, className: "text-primary" },
	warning: { icon: TriangleAlertIcon, className: "text-warning" },
};

/** a small sideways shake, so an error stands out from other toasts */
const ERROR_SHAKE_X = [0, -5, 5, -3, 3, 0];

type ToastCardProps = { toast: ToastItem };

/** One toast, styled like the table's selection action bar. Pauses while hovered or focused. */
export function ToastCard({ toast }: ToastCardProps) {
	const [isPaused, setIsPaused] = useState(false);
	const { icon: Icon, className: iconClassName } = ICONS[toast.type];

	// sync with a timer; restarts when the toast is replaced (same id, new content)
	useEffect(() => {
		if (isPaused) return;
		const timer = window.setTimeout(() => dismissToast(toast.id), toast.duration);
		return () => window.clearTimeout(timer);
	}, [toast, isPaused]);

	return (
		<motion.li
			layout
			role={toast.type === "error" ? "alert" : "status"}
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0, x: toast.type === "error" ? ERROR_SHAKE_X : 0 }}
			// x is here so an error that returns mid-exit shakes again
			exit={{ opacity: 0, y: 16, x: 0 }}
			transition={{
				type: "spring",
				bounce: 0.1,
				duration: 0.25,
				x: { type: "tween", ease: "easeInOut", duration: 0.3, delay: 0.1 },
			}}
			onMouseEnter={() => setIsPaused(true)}
			onMouseLeave={() => setIsPaused(false)}
			onFocus={() => setIsPaused(true)}
			onBlur={() => setIsPaused(false)}
			className="pointer-events-auto flex max-w-full items-center gap-1 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-lg"
		>
			<span className="flex min-w-0 items-center gap-2 px-2.5 text-sm">
				<Icon className={cn("size-4 shrink-0", iconClassName)} aria-hidden />
				<span className="min-w-0">{toast.message}</span>
			</span>
			{toast.action && (
				<>
					<Separator orientation="vertical" className="mx-1 h-5" />
					<Button
						variant="ghost"
						size="sm"
						onClick={() => {
							toast.action?.onClick();
							dismissToast(toast.id);
						}}
					>
						{toast.action.label}
					</Button>
				</>
			)}
			<Separator orientation="vertical" className="mx-1 h-5" />
			<Button variant="ghost" size="icon-sm" aria-label="Dismiss" onClick={() => dismissToast(toast.id)}>
				<XIcon />
			</Button>
		</motion.li>
	);
}
