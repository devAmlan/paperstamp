import { type ElementAsset, elementUrl } from "@/features/design-editor/element-catalog";
import { cn } from "@/lib/utils";

type ElementTileProps = {
	item: ElementAsset;
	onAdd: (item: ElementAsset) => void;
	className?: string;
};

export function ElementTile({ item, onAdd, className }: ElementTileProps) {
	return (
		<button
			type="button"
			aria-label={`Add ${item.label}`}
			title={item.label}
			onClick={() => onAdd(item)}
			className={cn(
				"flex aspect-[6/5] items-center justify-center rounded-xl border bg-paper p-4 transition-colors outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring",
				className,
			)}
		>
			<img src={elementUrl(item)} alt="" className="max-h-full max-w-full object-contain" />
		</button>
	);
}
