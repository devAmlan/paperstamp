import { AnimatePresence } from "motion/react";
import { useSyncExternalStore } from "react";
import { ToastCard } from "@/components/shared/toast-card";
import { getToasts, subscribeToasts } from "@/lib/toast";

/** Renders the app's toasts, centred at the bottom of the screen. Mount once, at the root. */
export function Toaster() {
	const toasts = useSyncExternalStore(subscribeToasts, getToasts);

	return (
		<section aria-label="Notifications" className="pointer-events-none fixed inset-x-0 bottom-6 z-100 flex justify-center px-4">
			<ol className="flex max-w-full flex-col items-center gap-2">
				<AnimatePresence initial={false}>
					{toasts.map((t) => (
						<ToastCard key={t.id} toast={t} />
					))}
				</AnimatePresence>
			</ol>
		</section>
	);
}
