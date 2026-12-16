import { QrCodeImage } from "@/features/design-editor/components/qr-code-image";
import { MISSING_IMAGE_SRC } from "@/features/design-editor/design-document";
import { type EditorElement, elementHeight, type PageSize } from "@/features/design-editor/editor-store";
import { pageUnit, textClassName, textStyle } from "@/features/design-editor/element-style";
import { useFonts } from "@/features/design-editor/hooks/use-fonts";
import { cn } from "@/lib/utils";

type DesignPageViewProps = {
	elements: readonly EditorElement[];
	page: PageSize;
	className?: string;
	/** CSS width; defaults to filling the parent */
	width?: string;
};

/** read-only render of a design; same geometry as the editor canvas */
export function DesignPageView({ elements, page, className, width }: DesignPageViewProps) {
	const u = pageUnit(page.width);
	useFonts(elements);
	function heightOf(element: EditorElement): string | undefined {
		const height = elementHeight(element);
		return height === undefined ? undefined : u(height);
	}

	return (
		<div
			className={cn("@container relative overflow-hidden bg-background", className)}
			// dynamic: paper size and orientation
			style={{ aspectRatio: page.width / page.height, width }}
		>
			{elements.map((element) => (
				<div
					key={element.id}
					className="absolute"
					// dynamic: element geometry in page units
					style={{
						left: u(element.x),
						top: u(element.y),
						width: u(element.width),
						height: heightOf(element),
						transform: `rotate(${element.rotation}deg)`,
					}}
				>
					{element.kind === "image" ? (
						<img
							src={element.src}
							alt={element.name}
							// same box the certificate shows for a missing image
							onError={(e) => {
								if (e.currentTarget.src !== MISSING_IMAGE_SRC) e.currentTarget.src = MISSING_IMAGE_SRC;
							}}
							className={cn("size-full", element.fit === "cover" ? "object-cover" : "object-fill")}
						/>
					) : element.kind === "qr" ? (
						<QrCodeImage element={element} />
					) : (
						<span className={textClassName(element)} style={textStyle(element, u)}>
							{element.text}
						</span>
					)}
				</div>
			))}
		</div>
	);
}
