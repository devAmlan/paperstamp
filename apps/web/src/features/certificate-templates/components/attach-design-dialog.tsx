import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ImageIcon, LockIcon, PlusIcon, RotateCwIcon } from "lucide-react";
import { motion } from "motion/react";
import { type ReactElement, useState } from "react";
import { EmptyIllustration } from "@/components/shared/empty-illustration";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATTACHABLE_DESIGNS_PARAMS } from "@/features/certificate-templates/attachable-designs";
import { ChooseDesignDialog } from "@/features/design-editor";
import {
	DESIGN_KIND_LABELS,
	DESIGN_KINDS,
	DesignCardThumbnail,
	type DesignKind,
	designListQueryOptions,
} from "@/features/designs";
import { useSession } from "@/hooks/use-session";
import { cn } from "@/lib/utils";

const ALL = "all";
const SKELETON_TILES = ["a", "b", "c"];

function isDesignKind(value: unknown): value is DesignKind {
	return DESIGN_KINDS.some((k) => k === value);
}

type AttachDesignDialogProps = {
	trigger: ReactElement;
	/** ids of the designs already attached; preselected when the dialog opens */
	attachedIds: readonly string[];
	onAttach: (ids: string[]) => void;
};

export function AttachDesignDialog({ trigger, attachedIds, onAttach }: AttachDesignDialogProps) {
	const { activeWorkspace } = useSession();
	const [isOpen, setIsOpen] = useState(false);
	const [kind, setKind] = useState<DesignKind | typeof ALL>(ALL);
	const [selectedIds, setSelectedIds] = useState<readonly string[]>([]);
	const designs = useQuery({
		...designListQueryOptions(activeWorkspace.id, ATTACHABLE_DESIGNS_PARAMS),
		enabled: isOpen,
	});
	const all = designs.data?.data ?? [];
	const visible = all.filter((d) => kind === ALL || d.kind === kind);

	function handleOpenChange(open: boolean) {
		setIsOpen(open);
		if (open) {
			setKind(ALL);
			setSelectedIds(attachedIds);
		}
	}

	function handleToggle(id: string, checked: boolean) {
		// keep the order designs were picked in: it becomes their display order
		setSelectedIds((prev) => (checked ? [...prev.filter((x) => x !== id), id] : prev.filter((x) => x !== id)));
	}

	function handleAttach() {
		onAttach([...selectedIds]);
		setIsOpen(false);
	}

	const createDesignButton = (
		<ChooseDesignDialog
			trigger={
				<Button variant="outline">
					<PlusIcon /> Create New Design
				</Button>
			}
		/>
	);

	return (
		<Dialog open={isOpen} onOpenChange={handleOpenChange}>
			<DialogTrigger render={trigger} />
			<DialogContent className="gap-0 p-0 sm:max-w-5xl">
				<motion.div
					className="flex h-[80vh] min-w-0 flex-col"
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					transition={{ duration: 0.2, ease: "easeOut" }}
				>
					<DialogHeader className="items-start gap-1.5 border-b px-6 py-5 pr-14 text-left">
						<DialogTitle className="text-xl">
							Select the design(s) you want to attach to the certificate template
						</DialogTitle>
						<DialogDescription className="text-sm">
							Select at least one design. Drafts must be published before they can be attached.
						</DialogDescription>
					</DialogHeader>
					<div className="shrink-0 overflow-x-auto border-b px-6">
						<Tabs value={kind} onValueChange={(v) => setKind(isDesignKind(v) ? v : ALL)}>
							<TabsList variant="line" className="w-max gap-6">
								<TabsTrigger value={ALL} className="flex-none">
									All Designs
								</TabsTrigger>
								{DESIGN_KINDS.map((k) => (
									<TabsTrigger key={k} value={k} className="flex-none">
										{DESIGN_KIND_LABELS[k]}s
									</TabsTrigger>
								))}
							</TabsList>
						</Tabs>
					</div>
					<div className="min-h-0 flex-1 overflow-y-auto">
						{designs.isPending ? (
							<div className="grid grid-cols-1 gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
								{SKELETON_TILES.map((key) => (
									<Skeleton key={key} className="h-56 rounded-xl" />
								))}
							</div>
						) : designs.isError ? (
							<div role="alert" className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
								<p className="text-sm text-muted-foreground">Couldn't load your designs.</p>
								<Button variant="outline" onClick={() => void designs.refetch()}>
									<RotateCwIcon /> Try again
								</Button>
							</div>
						) : all.length === 0 ? (
							<div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
								<ImageIcon className="size-16 text-muted-foreground/40" strokeWidth={1} />
								<p className="max-w-sm text-sm text-muted-foreground">
									You don't have any designs yet. Please create your first design to add it to the certificate
									template.
								</p>
								{createDesignButton}
							</div>
						) : visible.length === 0 ? (
							<div className="flex h-full flex-col items-center justify-center gap-6 p-6 text-center">
								<EmptyIllustration icon={ImageIcon} />
								<p className="text-sm text-muted-foreground">
									You don't have any {kind === ALL ? "" : `${DESIGN_KIND_LABELS[kind].toLowerCase()} `}designs yet.
								</p>
							</div>
						) : (
							<ul className="grid grid-cols-1 content-start gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
								{visible.map((d) => {
									const isSelected = selectedIds.includes(d.id);
									return (
										<li key={d.id}>
											<label
												className={cn(
													"flex flex-col overflow-hidden rounded-xl border transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
													d.isPrivate ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-muted/30",
													isSelected && "border-primary bg-primary/15 hover:bg-primary/15",
												)}
											>
												<div aria-hidden className="aspect-[4/3] overflow-hidden border-b bg-muted/40">
													<DesignCardThumbnail workspaceId={activeWorkspace.id} designId={d.id} />
												</div>
												<div className="flex items-center gap-3 p-4">
													<div className="flex min-w-0 flex-1 flex-col gap-0.5">
														<span className="truncate font-medium">{d.name}</span>
														<span className="flex items-center gap-1.5 text-sm text-muted-foreground">
															{d.isPrivate ? (
																<>
																	<LockIcon className="size-3.5" /> Draft: publish it to attach
																</>
															) : (
																DESIGN_KIND_LABELS[d.kind]
															)}
														</span>
													</div>
													<Checkbox
														aria-label={`Select ${d.name}`}
														checked={isSelected}
														disabled={d.isPrivate && !isSelected}
														onCheckedChange={(checked) => handleToggle(d.id, checked)}
													/>
												</div>
											</label>
										</li>
									);
								})}
							</ul>
						)}
					</div>
					{all.length > 0 && (
						<div className="flex shrink-0 justify-end gap-2 border-t px-6 py-4">
							{createDesignButton}
							<Button disabled={selectedIds.length === 0} onClick={handleAttach}>
								<CheckIcon /> Add to Certificate Template
							</Button>
						</div>
					)}
				</motion.div>
			</DialogContent>
		</Dialog>
	);
}
