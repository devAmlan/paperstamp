import { PlusIcon } from "lucide-react";
import type { ReactNode } from "react";
import { CustomUrlQrDialog } from "@/features/design-editor/components/custom-url-qr-dialog";
import { VERIFICATION_URL_PLACEHOLDER } from "@/features/design-editor/qr";
import type { QrSource } from "@/features/design-editor/editor-store";

const CARD_CLASS =
	"flex w-full flex-col gap-1.5 rounded-xl border p-4 text-left transition-colors outline-none hover:border-primary/60 hover:bg-muted/30 focus-visible:ring-2 focus-visible:ring-ring";

type QrCodesPanelProps = { onAdd: (source: QrSource, value: string) => void };

export function QrCodesPanel({ onAdd }: QrCodesPanelProps) {
	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4 font-medium">QR Codes</div>
			<div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
				<button
					type="button"
					className={CARD_CLASS}
					onClick={() => onAdd("verification", VERIFICATION_URL_PLACEHOLDER)}
				>
					<CardHeading>Verification Page</CardHeading>
					<span className="text-sm text-muted-foreground">
						Redirects to the certificate's verification page, where anyone can verify its validity.
					</span>
				</button>
				<CustomUrlQrDialog
					trigger={
						<button type="button" className={CARD_CLASS}>
							<CardHeading>Custom URL</CardHeading>
							<span className="text-sm text-muted-foreground">Redirects to the specified link.</span>
						</button>
					}
					onAdd={(url) => onAdd("custom", url)}
				/>
			</div>
		</>
	);
}

function CardHeading({ children }: { children: ReactNode }) {
	return (
		<span className="flex items-center gap-2 font-medium">
			<PlusIcon className="size-4" />
			{children}
		</span>
	);
}
