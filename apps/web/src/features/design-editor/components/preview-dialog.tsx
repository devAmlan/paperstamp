import { RotateCcwIcon } from "lucide-react";
import { type ReactElement, useState } from "react";
import { DatePicker } from "@/components/shared/date-picker";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Attribute } from "@/features/design-editor/attributes";
import { DesignPageView } from "@/features/design-editor/components/design-page-view";
import type { EditorElement, PageSize } from "@/features/design-editor/editor-store";
import {
	type PreviewData,
	resolvePlaceholders,
	samplePreviewData,
	usedAttributes,
} from "@/features/design-editor/preview-data";
import { useSession } from "@/hooks/use-session";
import type { DateFormat } from "@paperstamp/shared/date-format";

type PreviewDialogProps = {
	elements: readonly EditorElement[];
	customAttributes: readonly Attribute[];
	dateFormat: DateFormat;
	page: PageSize;
	trigger: ReactElement;
};

export function PreviewDialog({ elements, customAttributes, dateFormat, page, trigger }: PreviewDialogProps) {
	return (
		<Dialog>
			<DialogTrigger render={trigger} />
			<DialogContent className="flex h-[calc(100dvh-4rem)] max-h-[56rem] flex-col sm:max-w-6xl">
				<PreviewBody
					elements={elements}
					customAttributes={customAttributes}
					dateFormat={dateFormat}
					page={page}
				/>
			</DialogContent>
		</Dialog>
	);
}

// mounts with the dialog, so every open starts from fresh sample data
function PreviewBody({ elements, customAttributes, dateFormat, page }: Omit<PreviewDialogProps, "trigger">) {
	const { activeWorkspace } = useSession();
	const attributes = usedAttributes(elements, customAttributes);
	// issuer values are the workspace's own, so there's nothing to try out
	const editable = attributes.filter((a) => a.group !== "Issuer");
	const [data, setData] = useState<PreviewData>(() => samplePreviewData(attributes, activeWorkspace));

	function setValue(placeholder: string, value: string) {
		setData((prev) => ({ ...prev, [placeholder]: value }));
	}

	return (
		<div className="flex min-h-0 flex-1 flex-col">
			<div className="grid min-h-0 flex-1 grid-rows-[auto_minmax(20rem,1fr)] overflow-y-auto md:grid-cols-[22rem_1fr] md:grid-rows-[minmax(0,1fr)] md:overflow-visible">
				<div className="flex flex-col gap-6 overflow-y-auto border-b p-6 md:border-r md:border-b-0">
					<div className="flex flex-col gap-2">
						<DialogTitle className="text-xl">Preview your certificate design</DialogTitle>
						<DialogDescription>
							See how real data fills the attribute placeholders, so your design looks right after
							issuance.
						</DialogDescription>
					</div>
					{editable.length === 0 && (
						<p className="text-sm text-muted-foreground">
							This design has no attributes to fill in. Add some from the Attributes
							panel to try different values here.
						</p>
					)}
					{editable.map((attribute) => {
						const id = `preview-${attribute.placeholder}`;
						const value = data[attribute.placeholder] ?? "";
						return (
							<div key={attribute.placeholder} className="flex flex-col gap-2">
								<Label htmlFor={id}>{attribute.label}</Label>
								{attribute.type === "date" ? (
									<DatePicker id={id} value={value} onChange={(v) => setValue(attribute.placeholder, v)} />
								) : (
									<Input
										id={id}
										type={attribute.type === "email" ? "email" : "text"}
										value={value}
										onChange={(e) => setValue(attribute.placeholder, e.target.value)}
									/>
								)}
							</div>
						);
					})}
				</div>
				<div className="flex min-h-0 bg-muted/30 p-6 md:p-10">
					{/* a size container, so the page can fit both its width and height */}
					<div className="flex min-h-0 flex-1 items-center justify-center [container-type:size]">
						{elements.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								Your design is empty. Add text or uploads to preview it.
							</p>
						) : (
							<DesignPageView
								elements={resolvePlaceholders({ elements, customAttributes, dateFormat }, data)}
								page={page}
								className="border shadow-sm"
								// dynamic: largest size that fits the panel at the page's aspect ratio
								width={`min(100cqw, calc(100cqh * ${page.width / page.height}))`}
							/>
						)}
					</div>
				</div>
			</div>
			<div className="flex items-center justify-between border-t px-6 py-3">
				<Button variant="ghost" onClick={() => setData(samplePreviewData(attributes, activeWorkspace))}>
					<RotateCcwIcon /> Reset to default data
				</Button>
				<DialogClose render={<Button variant="outline" />}>Close</DialogClose>
			</div>
		</div>
	);
}
