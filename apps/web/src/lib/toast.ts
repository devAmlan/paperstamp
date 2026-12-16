/**
 * The app's toasts: `toast.success("Saved")`, `toast.error(message, { action })`. A tiny store that
 * `<Toaster />` renders; call it from anywhere (event handlers, mutations, non-React code).
 */

export type ToastType = "success" | "error" | "info" | "warning";

export type ToastAction = { label: string; onClick: () => void };

export type ToastOptions = {
	/** reuse an id to replace a toast instead of stacking another one */
	id?: string;
	/** ms before it closes; defaults depend on the type */
	duration?: number;
	action?: ToastAction;
};

export type ToastItem = {
	id: string;
	type: ToastType;
	message: string;
	duration: number;
	action?: ToastAction;
};

const DEFAULT_DURATION: Record<ToastType, number> = {
	success: 4000,
	info: 4000,
	warning: 6000,
	error: 6000,
};

/** older toasts close when more than this many are open */
const MAX_VISIBLE = 3;

let toasts: readonly ToastItem[] = [];
const listeners = new Set<() => void>();

function emit(next: readonly ToastItem[]) {
	toasts = next;
	for (const listener of listeners) listener();
}

export function subscribeToasts(listener: () => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

export function getToasts(): readonly ToastItem[] {
	return toasts;
}

function show(type: ToastType, message: string, options: ToastOptions = {}): string {
	const id = options.id ?? crypto.randomUUID();
	const item: ToastItem = {
		id,
		type,
		message,
		duration: options.duration ?? DEFAULT_DURATION[type],
		action: options.action,
	};
	const exists = toasts.some((t) => t.id === id);
	emit(exists ? toasts.map((t) => (t.id === id ? item : t)) : [...toasts, item].slice(-MAX_VISIBLE));
	return id;
}

export function dismissToast(id: string): void {
	emit(toasts.filter((t) => t.id !== id));
}

export const toast = {
	success: (message: string, options?: ToastOptions): string => show("success", message, options),
	error: (message: string, options?: ToastOptions): string => show("error", message, options),
	info: (message: string, options?: ToastOptions): string => show("info", message, options),
	warning: (message: string, options?: ToastOptions): string => show("warning", message, options),
	dismiss: dismissToast,
};
