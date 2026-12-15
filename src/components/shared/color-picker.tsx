import { type KeyboardEvent, type PointerEvent, type ReactElement, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { type Hsv, hexToHsv, hsvToHex, parseHex } from "@/lib/hsv";
import { cn } from "@/lib/utils";

// colours to pick from, not theme tokens
const PRESETS = [
	"#000000",
	"#242424",
	"#6b7280",
	"#d1d5db",
	"#ffffff",
	"#fdf8ec",
	"#c9a227",
	"#f5b301",
	"#c2410c",
	"#b91c1c",
	"#881337",
	"#7c3aed",
	"#4f39f6",
	"#1d6ce0",
	"#1e3a8a",
	"#047857",
];
const KEY_STEP = 1;
const KEY_STEP_LARGE = 10;

type ColorPickerProps = {
	label: string;
	/** `#rrggbb` */
	value: string;
	onChange: (color: string) => void;
	/** opens the picker; a swatch of the colour by default */
	trigger?: ReactElement;
};

export function ColorPicker({ label, value, onChange, trigger }: ColorPickerProps) {
	return (
		<Popover>
			<PopoverTrigger
				aria-label={label}
				title={label}
				render={
					trigger ?? (
						<Button variant="ghost" size="icon-sm">
							{/* dynamic: the colour itself */}
							<span aria-hidden className="size-5 rounded-md border shadow-xs" style={{ backgroundColor: value }} />
						</Button>
					)
				}
			/>
			<PopoverContent align="start" aria-label={label} className="w-60 gap-3 p-3">
				<ColorPanel value={parseHex(value) ?? "#000000"} onChange={onChange} />
			</PopoverContent>
		</Popover>
	);
}

type ColorPanelProps = { value: string; onChange: (color: string) => void };

function ColorPanel({ value, onChange }: ColorPanelProps) {
	/** what was last picked: grey and black have no hue of their own to go back to */
	const [picked, setPicked] = useState<Hsv>(() => hexToHsv(value));
	/** what's being typed; may not be a colour yet */
	const [draft, setDraft] = useState<string | null>(null);
	const hsv = hsvToHex(picked) === value ? picked : hexToHsv(value);

	function pick(next: Hsv) {
		setPicked(next);
		setDraft(null);
		onChange(hsvToHex(next));
	}

	function handleType(text: string) {
		setDraft(text);
		const color = parseHex(text);
		if (color) onChange(color);
	}

	return (
		<>
			<ShadeArea hsv={hsv} onChange={pick} />
			<Slider
				aria-label="Hue"
				min={0}
				max={359}
				value={[Math.min(359, Math.round(hsv.h))]}
				onValueChange={(v) => pick({ ...hsv, h: Array.isArray(v) ? (v[0] ?? hsv.h) : v })}
				className="[&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-thumb]]:size-4 [&_[data-slot=slider-track]]:h-3! [&_[data-slot=slider-track]]:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
			/>
			<div className="flex items-center gap-2">
				{/* dynamic: the colour itself */}
				<span aria-hidden className="size-8 shrink-0 rounded-lg border" style={{ backgroundColor: value }} />
				<Input
					aria-label="Hex color"
					spellCheck={false}
					value={draft ?? value.toUpperCase()}
					onChange={(e) => handleType(e.currentTarget.value)}
					onBlur={() => setDraft(null)}
					className="h-8 font-mono"
				/>
			</div>
			<div className="grid grid-cols-8 gap-1.5">
				{PRESETS.map((color) => (
					<button
						key={color}
						type="button"
						aria-label={color}
						aria-pressed={color === value}
						onClick={() => pick(hexToHsv(color))}
						className={cn(
							"aspect-square rounded-md border outline-none focus-visible:ring-2 focus-visible:ring-ring",
							color === value && "ring-2 ring-primary ring-offset-1 ring-offset-popover",
						)}
						// dynamic: the preset's colour
						style={{ backgroundColor: color }}
					/>
				))}
			</div>
		</>
	);
}

type ShadeAreaProps = { hsv: Hsv; onChange: (hsv: Hsv) => void };

/** saturation from left to right, brightness from bottom to top */
function ShadeArea({ hsv, onChange }: ShadeAreaProps) {
	const clamp = (n: number) => Math.max(0, Math.min(100, n));

	function pickAt(e: PointerEvent<HTMLDivElement>) {
		const box = e.currentTarget.getBoundingClientRect();
		onChange({
			...hsv,
			s: clamp(((e.clientX - box.left) / box.width) * 100),
			v: clamp(100 - ((e.clientY - box.top) / box.height) * 100),
		});
	}

	function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
		const step = e.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
		const moves: Record<string, Partial<Hsv>> = {
			ArrowLeft: { s: clamp(hsv.s - step) },
			ArrowRight: { s: clamp(hsv.s + step) },
			ArrowUp: { v: clamp(hsv.v + step) },
			ArrowDown: { v: clamp(hsv.v - step) },
		};
		const move = moves[e.key];
		if (!move) return;
		e.preventDefault();
		onChange({ ...hsv, ...move });
	}

	return (
		<div
			role="slider"
			tabIndex={0}
			aria-label="Saturation and brightness"
			aria-valuemin={0}
			aria-valuemax={100}
			aria-valuenow={Math.round(hsv.s)}
			aria-valuetext={`Saturation ${Math.round(hsv.s)}%, brightness ${Math.round(hsv.v)}%`}
			onPointerDown={(e) => {
				e.currentTarget.setPointerCapture(e.pointerId);
				pickAt(e);
			}}
			onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pickAt(e)}
			onKeyDown={handleKeyDown}
			className="relative h-36 cursor-crosshair touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
			// dynamic: shades of the picked hue
			style={{
				background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
			}}
		>
			<span
				aria-hidden
				className="pointer-events-none absolute size-4 -translate-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-black/20"
				// dynamic: where the colour is in the area
				style={{ left: `${hsv.s}%`, top: `${100 - hsv.v}%`, backgroundColor: hsvToHex(hsv) }}
			/>
		</div>
	);
}
