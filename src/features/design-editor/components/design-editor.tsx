import { type ReactNode, useEffect, useReducer, useState } from "react";
import { EditorCanvas } from "@/features/design-editor/components/editor-canvas";
import { EditorSidebar, type ToolId } from "@/features/design-editor/components/editor-sidebar";
import { type EditorDocument, pagePixels } from "@/features/design-editor/design-document";
import { elementAsUpload } from "@/features/design-editor/element-catalog";
import { attributeText } from "@/features/design-editor/text-presets";
import { type EditorHistory, editorHistoryReducer, initialHistory } from "@/features/design-editor/editor-history";
import type { EditorAction } from "@/features/design-editor/editor-store";
import { useUndoShortcuts } from "@/features/design-editor/hooks/use-undo-shortcuts";

function initialState(document: EditorDocument): EditorHistory {
	return initialHistory({
		paper: document.paper,
		orientation: document.orientation,
		dateFormat: document.dateFormat,
		customAttributes: [...document.customAttributes],
		elements: [...document.elements],
		selectedId: null,
		editingId: null,
	});
}

/** everything open in an editor: the design with its undo steps and selection, and the view of it */
export type EditorSession = { history: EditorHistory; zoom: number; tool: ToolId };

type DesignEditorProps = {
	/** the design to open; read once on mount, so key the editor by design id */
	initialDocument: EditorDocument;
	/** carry on from this session instead of opening `initialDocument`; read once on mount */
	initialSession?: EditorSession;
	onSessionChange?: (session: EditorSession) => void;
	/** page header, given the document as currently edited (e.g. for a save button) */
	renderHeader: (document: EditorDocument) => ReactNode;
};

export function DesignEditor({
	initialDocument,
	initialSession,
	onSessionChange,
	renderHeader,
}: DesignEditorProps) {
	const [zoom, setZoom] = useState(initialSession?.zoom ?? 95);
	const [tool, setTool] = useState<ToolId>(initialSession?.tool ?? "templates");
	const [history, dispatchHistory] = useReducer(
		editorHistoryReducer,
		initialDocument,
		(document) => initialSession?.history ?? initialState(document),
	);
	useEffect(() => onSessionChange?.({ history, zoom, tool }));
	const state = history.present;
	const { paper, orientation } = state;
	const page = pagePixels(paper, orientation);
	const canUndo = history.past.length > 0;
	const canRedo = history.future.length > 0;

	function dispatch(action: EditorAction) {
		dispatchHistory({ type: "apply", action, at: Date.now() });
	}
	const undo = () => dispatchHistory({ type: "undo" });
	const redo = () => dispatchHistory({ type: "redo" });
	useUndoShortcuts(undo, redo);

	function handleApplyTemplate(document: EditorDocument) {
		dispatch({
			type: "replaceDocument",
			paper: document.paper,
			orientation: document.orientation,
			elements: document.elements,
			customAttributes: document.customAttributes,
		});
	}

	return (
		<>
			{renderHeader({
				paper,
				orientation,
				dateFormat: state.dateFormat,
				elements: state.elements,
				customAttributes: state.customAttributes,
			})}
			<div className="flex min-h-0 flex-1">
				<EditorSidebar
					tool={tool}
					onToolChange={setTool}
					usedUploadIds={
						new Set(state.elements.flatMap((e) => (e.kind === "image" ? [e.uploadId] : [])))
					}
					onUpload={(upload) => dispatch({ type: "addImage", upload, page })}
					onUseUpload={(upload) => dispatch({ type: "addImage", upload, page })}
					onAddText={(specs) => dispatch({ type: "addText", specs, page })}
					customAttributes={state.customAttributes}
					onUseAttribute={(attribute) =>
						dispatch({ type: "addText", specs: [attributeText(attribute.placeholder)], page })
					}
					onCreateAttribute={(attribute) => dispatch({ type: "addAttribute", attribute })}
					dateFormat={state.dateFormat}
					elements={state.elements}
					selectedId={state.selectedId}
					dispatch={dispatch}
					onAddElement={(item) => dispatch({ type: "addImage", upload: elementAsUpload(item), page })}
					onAddQr={(source, value) => dispatch({ type: "addQr", source, value, page })}
					orientation={orientation}
					onApplyTemplate={handleApplyTemplate}
				/>
				<EditorCanvas
					orientation={orientation}
					paper={paper}
					onPaperChange={(next) =>
						dispatch({ type: "setPaper", paper: next, from: page, to: pagePixels(next, orientation) })
					}
					canUndo={canUndo}
					canRedo={canRedo}
					onUndo={undo}
					onRedo={redo}
					zoom={zoom}
					onZoomChange={setZoom}
					page={page}
					state={state}
					dispatch={dispatch}
					onUploadDeleted={(uploadId) => dispatchHistory({ type: "forgetUpload", uploadId })}
				/>
			</div>
		</>
	);
}
