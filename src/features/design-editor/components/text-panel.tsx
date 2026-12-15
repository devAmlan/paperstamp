import { PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DesignPageView } from "@/features/design-editor/components/design-page-view";
import { placeText, type TextSpec } from "@/features/design-editor/editor-store";
import { fontClassName } from "@/features/design-editor/fonts";
import {
	PLAIN_TEXT,
	TEXT_COMBINATIONS,
	TEXT_STYLES,
} from "@/features/design-editor/text-presets";
import { cn } from "@/lib/utils";

/** each combination laid out as it's placed, on a page that just fits it */
const COMBINATION_PREVIEWS = TEXT_COMBINATIONS.map((combo) => {
	const width = 1.08 * Math.max(...combo.specs.map((spec) => 2 * Math.abs(spec.offsetX ?? 0) + spec.width));
	const page = { width, height: width * 0.6 };
	return { ...combo, page, elements: combo.specs.map((spec) => placeText(spec, page)) };
});

const STYLE_BUTTON_CLASS: Record<(typeof TEXT_STYLES)[number]["id"], string> = {
	heading: "h-18 text-4xl font-bold",
	subheading: "h-14 text-2xl font-semibold",
	elegant: "h-14 text-2xl font-semibold",
	handwriting: "h-14 text-3xl",
	normal: "h-12 text-base",
	caption: "h-12 text-xs font-medium tracking-widest uppercase",
};

type TextPanelProps = { onAdd: (specs: readonly TextSpec[]) => void };

export function TextPanel({ onAdd }: TextPanelProps) {
	return (
		<>
			<div className="flex h-14 shrink-0 items-center border-b px-4 font-medium">Text</div>
			<div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4">
				<Button variant="outline" className="w-full" onClick={() => onAdd([PLAIN_TEXT])}>
					<PlusIcon /> Add text
				</Button>
				<section className="flex flex-col gap-3">
					<h3 className="text-sm text-muted-foreground">Text styles</h3>
					{TEXT_STYLES.map((style) => (
						<button
							key={style.id}
							type="button"
							onClick={() => onAdd([style.spec])}
							className={cn(
								"w-full rounded-xl border transition-colors outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring",
								fontClassName(style.spec.fontFamily),
								STYLE_BUTTON_CLASS[style.id],
							)}
						>
							{style.label}
						</button>
					))}
				</section>
				<section className="flex flex-col gap-3">
					<h3 className="text-sm text-muted-foreground">Combinations</h3>
					<ul className="grid grid-cols-2 gap-3">
						{COMBINATION_PREVIEWS.map((combo) => (
							<li key={combo.id}>
								<button
									type="button"
									aria-label={`Add ${combo.label}`}
									title={combo.label}
									onClick={() => onAdd(combo.specs)}
									className="w-full overflow-hidden rounded-xl border transition-colors outline-none hover:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring"
								>
									<DesignPageView elements={combo.elements} page={combo.page} />
								</button>
							</li>
						))}
					</ul>
				</section>
			</div>
		</>
	);
}
