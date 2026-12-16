import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { RotateCwIcon } from "lucide-react";
import { useState } from "react";
import { ConfirmPopover } from "@/components/shared/confirm-popover";
import { LoadMore } from "@/components/shared/load-more";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
	galleryCategoriesQueryOptions,
	galleryTemplatesQueryOptions,
} from "@/features/design-editor/api/gallery-queries";
import { DesignThumbnail } from "@/features/design-editor/components/design-thumbnail";
import { type EditorDocument, fromDesignDocument } from "@/features/design-editor/design-document";
import type { GalleryTemplate } from "@/features/design-editor/schemas";
import { cn } from "@/lib/utils";
import type { Orientation } from "@paperstamp/shared/design-document";

const ALL = "all";
const SKELETON_TILES = ["a", "b", "c", "d"];

type TemplatesPanelProps = {
	/** the design's orientation: the panel opens on matching templates */
	orientation: Orientation;
	/** whether applying a template would discard elements on the canvas */
	hasContent: boolean;
	onApply: (document: EditorDocument) => void;
};

/** gallery templates to swap into the current design */
export function TemplatesPanel({ orientation, hasContent, onApply }: TemplatesPanelProps) {
	const [shown, setShown] = useState<Orientation>(orientation);
	const [category, setCategory] = useState<string>(ALL);
	const categories = useQuery(galleryCategoriesQueryOptions);
	const templates = useInfiniteQuery(
		galleryTemplatesQueryOptions({ orientation: shown, category: category === ALL ? undefined : category }),
	);
	const tileAspect = shown === "landscape" ? "aspect-[4/3]" : "aspect-[3/4]";

	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4">
				<span className="font-medium">Templates</span>
			</div>
			<Tabs value={shown} onValueChange={(v) => setShown(v === "portrait" ? "portrait" : "landscape")}>
				<TabsList variant="line" className="w-full shrink-0 border-b">
					<TabsTrigger value="landscape">Landscape</TabsTrigger>
					<TabsTrigger value="portrait">Portrait</TabsTrigger>
				</TabsList>
			</Tabs>
			<div className="shrink-0 p-3">
				<Select value={category} onValueChange={(v) => v && setCategory(v)}>
					<SelectTrigger aria-label="Category" className="w-full">
						<SelectValue>
							{(value: string) =>
								value === ALL
									? "All categories"
									: (categories.data?.data.find((c) => c.id === value)?.label ?? value)
							}
						</SelectValue>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value={ALL}>All categories</SelectItem>
						{categories.data?.data.map((c) => (
							<SelectItem key={c.id} value={c.id}>
								{c.label}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
			<div className="min-h-0 flex-1 overflow-y-auto">
				{templates.isLoadingError ? (
					<div role="alert" className="flex flex-col items-center gap-3 p-6 text-center text-sm text-muted-foreground">
						Couldn't load templates.
						<Button variant="outline" size="sm" onClick={() => void templates.refetch()}>
							<RotateCwIcon /> Try again
						</Button>
					</div>
				) : templates.isPending ? (
					<div className="grid grid-cols-2 gap-3 p-3 pt-0">
						{SKELETON_TILES.map((key) => (
							<Skeleton key={key} className={cn("rounded-lg", tileAspect)} />
						))}
					</div>
				) : templates.data?.length === 0 ? (
					<p className="p-6 text-center text-sm text-muted-foreground">No templates match.</p>
				) : (
					<ul className="grid grid-cols-2 gap-3 p-3 pt-0">
						{templates.data?.map((t) => (
							<li key={t.id}>
								<TemplateTile template={t} hasContent={hasContent} aspect={tileAspect} onApply={onApply} />
							</li>
						))}
					</ul>
				)}
				<LoadMore query={templates} />
			</div>
		</>
	);
}

type TemplateTileProps = {
	template: GalleryTemplate;
	hasContent: boolean;
	aspect: string;
	onApply: (document: EditorDocument) => void;
};

function TemplateTile({ template, hasContent, aspect, onApply }: TemplateTileProps) {
	const document = fromDesignDocument(template.document);
	const tile = (
		<button
			type="button"
			aria-label={`Use template ${template.name}`}
			title={template.name}
			className={cn(
				"block w-full overflow-hidden rounded-lg border bg-muted/30 outline-none transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring",
				aspect,
			)}
			onClick={hasContent ? undefined : () => onApply(document)}
		>
			<DesignThumbnail document={document} className="p-1.5" />
		</button>
	);

	return hasContent ? (
		<ConfirmPopover
			title="Replace the current design?"
			description={`Everything on the canvas is replaced by “${template.name}”.`}
			confirmLabel="Replace"
			tone="warning"
			trigger={tile}
			onConfirm={() => onApply(document)}
		/>
	) : (
		tile
	);
}
