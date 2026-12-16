import { useQuery } from "@tanstack/react-query";
import {
	BoldIcon,
	ItalicIcon,
	MinusIcon,
	PlusIcon,
	TextAlignCenterIcon,
	TextAlignEndIcon,
	TextAlignStartIcon,
	UnderlineIcon,
	UnfoldVerticalIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { ColorPicker } from "@/components/shared/color-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import { Toggle } from "@/components/ui/toggle";
import { googleFontsQueryOptions } from "@/features/design-editor/api/font-queries";
import { FontPicker } from "@/features/design-editor/components/font-picker";
import {
	type ElementPatch,
	LINE_HEIGHT,
	type TextAlign,
	type TextElement,
} from "@/features/design-editor/editor-store";
import { fontOptions, nearestWeight } from "@/features/design-editor/fonts";

const REGULAR = 400;
const BOLD = 700;
const WEIGHT_LABELS: Readonly<Record<number, string>> = {
	100: "Thin",
	200: "Extra Light",
	300: "Light",
	[REGULAR]: "Regular",
	500: "Medium",
	600: "Semi Bold",
	[BOLD]: "Bold",
	800: "Extra Bold",
	900: "Black",
};

const MIN_FONT_SIZE = 4;
const MAX_FONT_SIZE = 400;

const ALIGNMENTS: { value: TextAlign; label: string; icon: typeof TextAlignCenterIcon }[] = [
	{ value: "left", label: "Align left", icon: TextAlignStartIcon },
	{ value: "center", label: "Align center", icon: TextAlignCenterIcon },
	{ value: "right", label: "Align right", icon: TextAlignEndIcon },
];

type TextToolbarProps = { element: TextElement; onChange: (patch: ElementPatch) => void };

/** Formatting of the selected text. Key it by element, so a half-typed size isn't carried over. */
export function TextToolbar({ element, onChange }: TextToolbarProps) {
	const { data: googleFonts } = useQuery(googleFontsQueryOptions);
	const fonts = useMemo(() => fontOptions(googleFonts ?? []), [googleFonts]);
	const weights = fonts.find((font) => font.value === element.fontFamily)?.weights ?? [element.fontWeight];
	return (
		<>
			<FontPicker
				fonts={fonts}
				value={element.fontFamily}
				onPick={(font) =>
					onChange({ fontFamily: font.value, fontWeight: nearestWeight(font.weights, element.fontWeight) })
				}
			/>
			<Select value={element.fontWeight} onValueChange={(v) => v && onChange({ fontWeight: v })}>
				<SelectTrigger aria-label="Font weight" size="sm" className="w-28 shrink-0">
					<SelectValue>{(value: number) => WEIGHT_LABELS[value] ?? value}</SelectValue>
				</SelectTrigger>
				<SelectContent>
					{weights.map((weight) => (
						<SelectItem key={weight} value={weight}>
							{WEIGHT_LABELS[weight] ?? weight}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			<FontSize value={element.fontSize} onChange={(fontSize) => onChange({ fontSize })} />
			<TextColor value={element.color} onChange={(color) => onChange({ color })} />
			<Toggle
				size="sm"
				aria-label="Bold"
				title="Bold"
				disabled={!weights.includes(REGULAR) || !weights.includes(BOLD)}
				pressed={element.fontWeight >= BOLD}
				onPressedChange={(isBold) => onChange({ fontWeight: isBold ? BOLD : REGULAR })}
			>
				<BoldIcon />
			</Toggle>
			<Toggle
				size="sm"
				aria-label="Italic"
				title="Italic"
				pressed={element.isItalic}
				onPressedChange={(isItalic) => onChange({ isItalic })}
			>
				<ItalicIcon />
			</Toggle>
			<Toggle
				size="sm"
				aria-label="Underline"
				title="Underline"
				pressed={element.isUnderlined ?? false}
				onPressedChange={(isUnderlined) => onChange({ isUnderlined })}
			>
				<UnderlineIcon />
			</Toggle>
			<Separator orientation="vertical" className="h-4" />
			<Alignment value={element.textAlign ?? "center"} onChange={(textAlign) => onChange({ textAlign })} />
			<Spacing element={element} onChange={onChange} />
		</>
	);
}

function FontSize({ value, onChange }: { value: number; onChange: (size: number) => void }) {
	/** what's being typed; may not be a valid size yet */
	const [draft, setDraft] = useState<string | null>(null);
	const size = Math.round(value);

	function handleType(text: string) {
		setDraft(text);
		const typed = Number(text);
		if (typed >= MIN_FONT_SIZE && typed <= MAX_FONT_SIZE) onChange(typed);
	}

	return (
		<div className="flex shrink-0 items-center rounded-lg border">
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Smaller text"
				disabled={size <= MIN_FONT_SIZE}
				onClick={() => onChange(size - 1)}
			>
				<MinusIcon />
			</Button>
			<Input
				aria-label="Font size"
				inputMode="numeric"
				value={draft ?? size}
				onChange={(e) => handleType(e.currentTarget.value)}
				onBlur={() => setDraft(null)}
				className="h-7 w-11 rounded-none border-0 px-0 text-center shadow-none"
			/>
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Larger text"
				disabled={size >= MAX_FONT_SIZE}
				onClick={() => onChange(size + 1)}
			>
				<PlusIcon />
			</Button>
		</div>
	);
}

/** an "A" over a bar of the colour */
function TextColor({ value, onChange }: { value: string; onChange: (color: string) => void }) {
	return (
		<ColorPicker
			label="Text color"
			value={value}
			onChange={onChange}
			trigger={
				<Button variant="ghost" size="icon-sm" className="shrink-0 flex-col gap-0.5">
					<span aria-hidden className="font-sans text-sm leading-none font-semibold">
						A
					</span>
					{/* dynamic: the text's own colour */}
					<span aria-hidden className="h-1 w-4 rounded-full border" style={{ backgroundColor: value }} />
				</Button>
			}
		/>
	);
}

function Alignment({ value, onChange }: { value: TextAlign; onChange: (align: TextAlign) => void }) {
	const Current = ALIGNMENTS.find((a) => a.value === value)?.icon ?? TextAlignCenterIcon;
	return (
		<Popover>
			<PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Alignment" title="Alignment" />}>
				<Current />
			</PopoverTrigger>
			<PopoverContent className="flex w-auto flex-row gap-1 p-1">
				{ALIGNMENTS.map(({ value: align, label, icon: Icon }) => (
					<Toggle
						key={align}
						size="sm"
						aria-label={label}
						title={label}
						pressed={align === value}
						onPressedChange={() => onChange(align)}
					>
						<Icon />
					</Toggle>
				))}
			</PopoverContent>
		</Popover>
	);
}

function Spacing({ element, onChange }: TextToolbarProps) {
	const lineHeight = element.lineHeight ?? LINE_HEIGHT;
	return (
		<Popover>
			<PopoverTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Spacing" title="Spacing" />}>
				<UnfoldVerticalIcon />
			</PopoverTrigger>
			<PopoverContent className="flex w-64 flex-col gap-4 p-4">
				<SpacingSlider
					label="Line spacing"
					value={lineHeight}
					min={0.8}
					max={3}
					step={0.05}
					onChange={(next) => onChange({ lineHeight: next })}
				/>
				<SpacingSlider
					label="Letter spacing"
					value={element.letterSpacing}
					min={-5}
					max={30}
					step={0.5}
					onChange={(next) => onChange({ letterSpacing: next })}
				/>
			</PopoverContent>
		</Popover>
	);
}

type SpacingSliderProps = {
	label: string;
	value: number;
	min: number;
	max: number;
	step: number;
	onChange: (value: number) => void;
};

function SpacingSlider({ label, value, onChange, ...range }: SpacingSliderProps) {
	return (
		<div className="flex flex-col gap-2 text-sm">
			<div className="flex justify-between">
				{label} <span className="text-muted-foreground">{Number(value.toFixed(2))}</span>
			</div>
			<Slider
				aria-label={label}
				value={[value]}
				onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] ?? value) : v)}
				{...range}
			/>
		</div>
	);
}
