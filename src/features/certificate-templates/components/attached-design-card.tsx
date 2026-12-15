import { ArrowDownIcon, ArrowUpIcon, EyeIcon, FileBadgeIcon, LockIcon, Trash2Icon } from "lucide-react";
import { CertificateLightbox } from "@/components/shared/certificate-lightbox";
import { ConfirmPopover } from "@/components/shared/confirm-popover";
import { Button } from "@/components/ui/button";
import { DesignCardThumbnail, DesignPreview } from "@/features/designs";
import { useSession } from "@/hooks/use-session";

/** what the card shows; `kind` is a display label when known */
export type AttachedDesignInfo = { id: string; name: string; kind?: string };

type AttachedDesignCardProps = {
	design: AttachedDesignInfo;
	canMoveUp: boolean;
	canMoveDown: boolean;
	onMoveUp: () => void;
	onMoveDown: () => void;
	onRemove: () => void;
};

export function AttachedDesignCard({
	design,
	canMoveUp,
	canMoveDown,
	onMoveUp,
	onMoveDown,
	onRemove,
}: AttachedDesignCardProps) {
	const { activeWorkspace } = useSession();

	return (
		<div className="flex overflow-hidden rounded-xl border">
			<div aria-hidden className="w-32 shrink-0 bg-muted/40 sm:w-48">
				<DesignCardThumbnail workspaceId={activeWorkspace.id} designId={design.id} />
			</div>
			<div className="flex min-w-0 flex-1 flex-col gap-1 p-4">
				<span className="truncate font-medium">{design.name}</span>
				{design.kind && (
					<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
						<FileBadgeIcon className="size-4" /> {design.kind}
					</span>
				)}
				<div className="mt-auto flex flex-wrap items-center gap-1 pt-3">
					<CertificateLightbox
						title={`Preview of ${design.name}`}
						trigger={
							<Button
								type="button"
								variant="ghost"
								size="sm"
								className="-ml-2 text-primary hover:text-primary"
							>
								<EyeIcon /> Preview
							</Button>
						}
					>
						<DesignPreview workspaceId={activeWorkspace.id} designId={design.id} />
					</CertificateLightbox>
					<div className="ml-auto flex items-center">
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label={`Move ${design.name} up`}
							disabled={!canMoveUp}
							onClick={onMoveUp}
						>
							<ArrowUpIcon />
						</Button>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label={`Move ${design.name} down`}
							disabled={!canMoveDown}
							onClick={onMoveDown}
						>
							<ArrowDownIcon />
						</Button>
						{/* ponytail: locking has no spec yet */}
						<Button type="button" variant="ghost" size="icon-sm" aria-label={`Lock ${design.name}`}>
							<LockIcon />
						</Button>
						<ConfirmPopover
							title="Remove this design?"
							description={`“${design.name}” will be detached from this certificate template. The design itself is kept.`}
							confirmLabel="Remove"
							tone="destructive"
							onConfirm={onRemove}
							trigger={
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={`Remove ${design.name}`}
								>
									<Trash2Icon />
								</Button>
							}
						/>
					</div>
				</div>
			</div>
		</div>
	);
}
