import { useInfiniteQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2Icon } from "lucide-react";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { LoadMore } from "@/components/shared/load-more";
import { uploadListQueryOptions, useDeleteUpload } from "@/features/design-editor/api/asset-queries";
import type { Upload } from "@/features/design-editor/editor-store";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type UploadGridProps = {
	/** uploads to mark as already in use (e.g. on the page) */
	usedUploadIds: ReadonlySet<string>;
	/** an upload was clicked */
	onUse: (upload: Upload) => void;
	/** accessible name of each upload's button */
	itemLabel: (upload: Upload) => string;
	/** classes for the grid, e.g. its column count (two by default) */
	className?: string;
};

/** The workspace's uploaded images, to pick from. */
export function UploadGrid({ usedUploadIds, onUse, itemLabel, className }: UploadGridProps) {
	const { activeWorkspace, user } = useSession();
	const query = useInfiniteQuery(uploadListQueryOptions(activeWorkspace.id));
	const { data: uploads, isPending } = query;
	const onRetry = () => void query.refetch();
	const deleteUpload = useDeleteUpload(activeWorkspace.id);

	function handleDelete(upload: Upload) {
		deleteUpload.mutate(upload, {
			onSuccess: () => toast.success("Image deleted"),
			onError: (e) => toast.error(isApiError(e) ? e.message : "Couldn't delete the image. Please try again."),
		});
	}
	if (isPending) {
		return (
			<div className={cn("grid grid-cols-2 gap-3", className)} aria-busy>
				{Array.from({ length: 4 }, (_, i) => (
					<Skeleton key={i} className="aspect-[4/3] rounded-lg" />
				))}
			</div>
		);
	}
	if (!uploads) {
		return (
			<div role="alert" className="flex flex-col items-center gap-2 text-center text-sm text-muted-foreground">
				Couldn't load your uploads.
				<Button variant="outline" size="sm" onClick={onRetry}>
					Try again
				</Button>
			</div>
		);
	}
	if (uploads.length === 0 && !query.hasNextPage) {
		return (
			<p className="text-center text-sm text-muted-foreground">
				Logos, signatures and other images you upload are kept here for every design in this workspace.
			</p>
		);
	}
	return (
		<section className="flex flex-col gap-3">
			<h3 className="text-sm text-muted-foreground">Your Uploads</h3>
			<ul className={cn("grid grid-cols-2 gap-3", className)}>
				{uploads.map((upload) => (
					<li key={upload.id} className="group relative">
						<button
							type="button"
							aria-label={itemLabel(upload)}
							title={upload.name}
							onClick={() => onUse(upload)}
							className={cn(
								"flex aspect-[4/3] w-full items-center justify-center rounded-lg border bg-muted/30 p-2 transition-colors outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring",
								usedUploadIds.has(upload.id) && "border-primary",
							)}
						>
							<img src={upload.url} alt="" className="max-h-full max-w-full object-contain" />
						</button>
						{upload.uploadedById === user.id && (
							<ConfirmDeleteDialog
								title="Delete this image?"
								description="It's removed from your uploads. Designs and certificates that already use it keep showing it."
								onConfirm={() => handleDelete(upload)}
								trigger={
									<Button
										variant="outline"
										size="icon-xs"
										aria-label={`Delete ${upload.name}`}
										disabled={deleteUpload.isPending && deleteUpload.variables.id === upload.id}
										className="absolute top-1.5 right-1.5 bg-background opacity-0 shadow-sm transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
									>
										<Trash2Icon />
									</Button>
								}
							/>
						)}
					</li>
				))}
			</ul>
			<LoadMore query={query} />
		</section>
	);
}
