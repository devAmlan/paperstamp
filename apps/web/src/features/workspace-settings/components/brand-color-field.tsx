import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRAND_COLOR_PRESETS } from "@/features/workspace-settings/brand-colors";
import { hexColorSchema, readableOn } from "@/lib/color";
import { cn } from "@/lib/utils";

type BrandColorFieldProps = { value: string; onChange: (value: string) => void };

export function BrandColorField({ value, onChange }: BrandColorFieldProps) {
	// the typed text can be mid-edit (invalid); only valid colours are passed up
	const [draft, setDraft] = useState(value);
	const [error, setError] = useState<string | null>(null);

	function handleDraftChange(text: string) {
		const withHash = text.startsWith("#") ? text : `#${text}`;
		setDraft(withHash);
		const parsed = hexColorSchema.safeParse(withHash);
		if (parsed.success) {
			setError(null);
			onChange(parsed.data);
		}
	}

	function handleBlur() {
		const parsed = hexColorSchema.safeParse(draft);
		setError(parsed.success ? null : (parsed.error.issues[0]?.message ?? "Enter a valid colour"));
	}

	function handlePreset(preset: string) {
		setDraft(preset);
		setError(null);
		onChange(preset);
	}

	return (
		<div className="flex flex-col gap-4">
			<div role="radiogroup" aria-label="Preset brand colours" className="flex flex-wrap gap-2">
				{BRAND_COLOR_PRESETS.map((preset) => {
					const isSelected = preset.value === value;
					return (
						// biome-ignore lint/a11y/useSemanticElements: colour swatches styled as a radio group
						<button
							key={preset.value}
							type="button"
							role="radio"
							aria-checked={isSelected}
							aria-label={preset.name}
							title={`${preset.name} ${preset.value}`}
							onClick={() => handlePreset(preset.value)}
							className={cn(
								"flex size-8 items-center justify-center rounded-full border border-foreground/25 ring-offset-2 ring-offset-background outline-none focus-visible:ring-2 focus-visible:ring-ring",
								isSelected && "ring-2 ring-foreground",
							)}
							// dynamic: user-facing brand colour
							style={{ backgroundColor: preset.value, color: readableOn(preset.value) }}
						>
							{isSelected && <CheckIcon className="size-4" />}
						</button>
					);
				})}
			</div>
			<div className="flex flex-col gap-2">
				<Label htmlFor="brand-color-hex">Hex code</Label>
				<div className="relative w-40">
					<span
						aria-hidden
						className="absolute top-1/2 left-2.5 size-5 -translate-y-1/2 rounded-md border"
						// dynamic: last valid brand colour
						style={{ backgroundColor: value }}
					/>
					<Input
						id="brand-color-hex"
						value={draft}
						maxLength={7}
						spellCheck={false}
						autoComplete="off"
						onChange={(e) => handleDraftChange(e.target.value)}
						onBlur={handleBlur}
						aria-invalid={error !== null}
						aria-describedby={error ? "brand-color-error" : undefined}
						className="pl-10 font-mono uppercase"
					/>
				</div>
				{error && (
					<p id="brand-color-error" className="text-sm text-destructive">
						{error}
					</p>
				)}
			</div>
		</div>
	);
}
