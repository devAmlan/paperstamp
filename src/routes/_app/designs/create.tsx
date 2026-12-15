import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import confetti from "canvas-confetti";
import { ArrowLeftIcon, PlusIcon, SearchXIcon } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "@/lib/toast";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { galleryTemplateQueryOptions } from "@/features/design-editor/api/gallery-queries";
import { DesignEditor } from "@/features/design-editor/components/design-editor";
import { DesignEditorHeader } from "@/features/design-editor/components/design-editor-header";
import {
	BLANK_EDITOR_DOCUMENT,
	type EditorDocument,
	fromDesignDocument,
	toDesignDocument,
} from "@/features/design-editor/design-document";
import { handOffEditor, type LiveEditor } from "@/features/designs/created-design";
import { designListQueryOptions } from "@/features/designs/api/design-queries";
import { CreateDesignAction } from "@/features/designs/components/create-design-action";
import type { Design } from "@/features/designs/schemas";
import { DEFAULT_NAME_SEARCH_PARAMS, nextDefaultDesignName } from "@/features/designs/default-name";
import { useSession } from "@/hooks/use-session";
import { isApiError } from "@/lib/api-client";
import { getActiveWorkspace, sessionQueryOptions } from "@/lib/session";

export const Route = createFileRoute("/_app/designs/create")({
	/** `galleryTemplateId`: start from that gallery template; otherwise from a blank page */
	validateSearch: z.object({ galleryTemplateId: z.string().optional().catch(undefined) }),
	loaderDeps: ({ search }) => ({ galleryTemplateId: search.galleryTemplateId }),
	loader: async ({ context: { queryClient }, deps }) => {
		const session = await queryClient.ensureQueryData(sessionQueryOptions);
		const workspace = session ? getActiveWorkspace(session) : undefined;
		// prefetch only: failures show inline (or fall back to "Design #1") instead of the route error screen
		await Promise.all([
			workspace &&
				queryClient.prefetchQuery(designListQueryOptions(workspace.id, DEFAULT_NAME_SEARCH_PARAMS)),
			deps.galleryTemplateId &&
				queryClient.prefetchQuery(galleryTemplateQueryOptions(deps.galleryTemplateId)),
		]);
	},
	component: CreateDesignPage,
});

function celebrate() {
	toast.success("Design template saved as a draft");
	confetti({ particleCount: 120, spread: 80, startVelocity: 45, origin: { x: 0.5, y: 1 } });
}

function CreateDesignPage() {
	const { galleryTemplateId } = Route.useSearch();
	const { activeWorkspace } = useSession();
	const defaultName = useQuery({
		...designListQueryOptions(activeWorkspace.id, DEFAULT_NAME_SEARCH_PARAMS),
		select: (list) => nextDefaultDesignName(list.data.map((design) => design.name)),
	});
	const template = useQuery({
		...galleryTemplateQueryOptions(galleryTemplateId ?? ""),
		enabled: galleryTemplateId !== undefined,
	});

	// the name is only a suggestion, so a failed lookup still lets the user start
	if (defaultName.isPending) return <CreateDesignPending />;
	const initialName = defaultName.data ?? nextDefaultDesignName([]);

	if (!galleryTemplateId) {
		return <NewDesign key="blank" initialDocument={BLANK_EDITOR_DOCUMENT} initialName={initialName} />;
	}
	if (template.isPending) return <CreateDesignPending />;
	if (template.isError) {
		return isApiError(template.error, 404) || isApiError(template.error, 400) ? (
			<TemplateNotFound />
		) : (
			<TemplateLoadError onRetry={() => void template.refetch()} />
		);
	}
	return (
		// keyed so switching template starts a fresh editor
		<NewDesign
			key={template.data.id}
			initialDocument={fromDesignDocument(template.data.document)}
			initialName={initialName}
		/>
	);
}

type NewDesignProps = { initialDocument: EditorDocument; initialName: string };

function NewDesign({ initialDocument, initialName }: NewDesignProps) {
	const { activeWorkspace } = useSession();
	const navigate = useNavigate();
	const [name, setName] = useState(initialName);
	// read once: the editor owns the document from here on
	const [startingDocument] = useState(initialDocument);
	const editorRef = useRef<LiveEditor | null>(null);

	/** carries on in the edit page, which autosaves */
	function handleCreated(design: Design) {
		celebrate();
		handOffEditor(design, editorRef);
		void navigate({
			to: "/designs/$designId",
			params: { designId: design.id },
			search: { created: true },
			replace: true,
		});
	}

	return (
		<DesignEditor
			initialDocument={startingDocument}
			onSessionChange={(session) => {
				editorRef.current = { name, session };
			}}
			renderHeader={(document) => (
				<DesignEditorHeader title="New Design Template" name={name} onNameChange={setName}>
					<CreateDesignAction
						workspaceId={activeWorkspace.id}
						name={name}
						document={toDesignDocument(document)}
						onCreated={handleCreated}
					/>
				</DesignEditorHeader>
			)}
		/>
	);
}

function CreateDesignPending() {
	return (
		<div className="flex flex-1 flex-col" aria-busy>
			<div className="flex h-14 items-center gap-2 border-b px-4">
				<Skeleton className="h-8 w-48" />
				<Skeleton className="ml-auto h-8 w-72" />
				<Skeleton className="h-8 w-40" />
			</div>
			<div className="flex min-h-0 flex-1">
				<Skeleton className="m-4 w-80 rounded-xl" />
				<Skeleton className="m-4 flex-1 rounded-xl" />
			</div>
		</div>
	);
}

function TemplateNotFound() {
	return (
		<div className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
			<SearchXIcon className="size-10 text-muted-foreground" aria-hidden />
			<div className="flex max-w-sm flex-col gap-1">
				<h1 className="text-lg font-medium">Template not found</h1>
				<p className="text-sm text-muted-foreground">
					This gallery template is no longer available. Start from a blank page instead.
				</p>
			</div>
			<div className="flex gap-2">
				<Button variant="outline" nativeButton={false} render={<Link to="/designs" />}>
					<ArrowLeftIcon /> Back to Design Templates
				</Button>
				<Button nativeButton={false} render={<Link to="/designs/create" />}>
					<PlusIcon /> Start blank
				</Button>
			</div>
		</div>
	);
}

function TemplateLoadError({ onRetry }: { onRetry: () => void }) {
	return (
		<div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
			<h1 className="text-lg font-medium">Couldn't load the template</h1>
			<p className="max-w-sm text-sm text-muted-foreground">
				Check your connection and try again, or start from a blank page.
			</p>
			<div className="flex gap-2">
				<Button variant="outline" onClick={onRetry}>
					Try again
				</Button>
				<Button nativeButton={false} render={<Link to="/designs/create" />}>Start blank</Button>
			</div>
		</div>
	);
}
