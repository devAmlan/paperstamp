import {
	BracketsIcon,
	ImageIcon,
	LayersIcon,
	LayoutTemplateIcon,
	type LucideIcon,
	QrCodeIcon,
	ShapesIcon,
	TypeIcon,
} from "lucide-react";
import type { Attribute } from "@/features/design-editor/attributes";
import { AttributesPanel } from "@/features/design-editor/components/attributes-panel";
import { ElementsPanel } from "@/features/design-editor/components/elements-panel";
import { LayersPanel } from "@/features/design-editor/components/layers-panel";
import { QrCodesPanel } from "@/features/design-editor/components/qr-codes-panel";
import type { ElementAsset } from "@/features/design-editor/element-catalog";
import { TemplatesPanel } from "@/features/design-editor/components/templates-panel";
import { TextPanel } from "@/features/design-editor/components/text-panel";
import { UploadsPanel } from "@/features/design-editor/components/uploads-panel";
import { BLANK_EDITOR_DOCUMENT, type EditorDocument } from "@/features/design-editor/design-document";
import type {
	EditorAction,
	EditorElement,
	QrSource,
	TextSpec,
	Upload,
} from "@/features/design-editor/editor-store";
import { cn } from "@/lib/utils";
import type { DateFormat } from "@paperstamp/shared/date-format";
import type { Orientation } from "@paperstamp/shared/design-document";

/** QR codes are hidden for now; designs that already have one still show and edit it */
const IS_QR_ENABLED = false;

const ALL_TOOLS = [
	{ id: "templates", label: "Templates", icon: LayoutTemplateIcon },
	{ id: "uploads", label: "Uploads", icon: ImageIcon },
	{ id: "elements", label: "Elements", icon: ShapesIcon },
	{ id: "text", label: "Text", icon: TypeIcon },
	{ id: "attributes", label: "Attributes", icon: BracketsIcon },
	{ id: "qr", label: "QR Codes", icon: QrCodeIcon },
	{ id: "layers", label: "Layers", icon: LayersIcon },
] as const satisfies readonly { id: string; label: string; icon: LucideIcon }[];

export type ToolId = (typeof ALL_TOOLS)[number]["id"];

const TOOLS = ALL_TOOLS.filter((t) => IS_QR_ENABLED || t.id !== "qr");

type EditorSidebarProps = {
	/** the open panel */
	tool: ToolId;
	onToolChange: (tool: ToolId) => void;
	usedUploadIds: ReadonlySet<string>;
	onUpload: (upload: Upload) => void;
	onUseUpload: (upload: Upload) => void;
	onAddText: (specs: readonly TextSpec[]) => void;
	customAttributes: readonly Attribute[];
	onUseAttribute: (attribute: Attribute) => void;
	onCreateAttribute: (attribute: Attribute) => void;
	dateFormat: DateFormat;
	elements: readonly EditorElement[];
	selectedId: string | null;
	dispatch: (action: EditorAction) => void;
	onAddElement: (item: ElementAsset) => void;
	onAddQr: (source: QrSource, value: string) => void;
	orientation: Orientation;
	onApplyTemplate: (document: EditorDocument) => void;
};

export function EditorSidebar({
	tool,
	onToolChange,
	usedUploadIds,
	onUpload,
	onUseUpload,
	onAddText,
	customAttributes,
	onUseAttribute,
	onCreateAttribute,
	dateFormat,
	elements,
	selectedId,
	dispatch,
	onAddElement,
	onAddQr,
	orientation,
	onApplyTemplate,
}: EditorSidebarProps) {
	return (
		<div className="flex min-h-0 shrink-0 border-r">
			<nav className="flex w-20 shrink-0 flex-col border-r">
				{TOOLS.map((t) => (
					<button
						key={t.id}
						type="button"
						onClick={() => onToolChange(t.id)}
						className={cn(
							"flex h-18 flex-col items-center justify-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground [&_svg]:size-5",
							tool === t.id && "bg-primary/30 text-primary",
						)}
					>
						<t.icon />
						{t.label}
					</button>
				))}
			</nav>
			<div className="flex min-h-0 w-72 flex-col">
				{tool === "templates" ? (
					<TemplatesPanel
						orientation={orientation}
						hasContent={elements.some((e) => !BLANK_EDITOR_DOCUMENT.elements.includes(e))}
						onApply={onApplyTemplate}
					/>
				) : tool === "uploads" ? (
					<UploadsPanel
						usedUploadIds={usedUploadIds}
						onUpload={onUpload}
						onUse={onUseUpload}
					/>
				) : tool === "elements" ? (
					<ElementsPanel onAdd={onAddElement} />
				) : tool === "text" ? (
					<TextPanel onAdd={onAddText} />
				) : tool === "attributes" ? (
					<AttributesPanel
						customAttributes={customAttributes}
						onUse={onUseAttribute}
						onCreate={onCreateAttribute}
						dateFormat={dateFormat}
						onDateFormatChange={(next) => dispatch({ type: "setDateFormat", dateFormat: next })}
					/>
				) : tool === "qr" ? (
					<QrCodesPanel onAdd={onAddQr} />
				) : (
					<LayersPanel elements={elements} selectedId={selectedId} dispatch={dispatch} />
				)}
			</div>
		</div>
	);
}
