import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronDownIcon, SearchIcon } from "lucide-react";
import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { googleFontsQueryOptions } from "@/features/design-editor/api/font-queries";
import type { FontFamily } from "@/features/design-editor/editor-store";
import {
	type FontOption,
	fontClassName,
	fontFamilyCss,
	loadFont,
} from "@/features/design-editor/fonts";
import { cn } from "@/lib/utils";

/** rows have a fixed height, so only those in view are drawn (and their fonts loaded) */
const ROW_HEIGHT = 36;
const LIST_HEIGHT = 8 * ROW_HEIGHT;

type FontPickerProps = {
	fonts: readonly FontOption[];
	value: FontFamily;
	onPick: (font: FontOption) => void;
};

/** searchable list of fonts, each shown in its own letters */
export function FontPicker({ fonts, value, onPick }: FontPickerProps) {
	const [isOpen, setIsOpen] = useState(false);
	const current = fonts.find((font) => font.value === value);
	return (
		<Popover open={isOpen} onOpenChange={setIsOpen}>
			<PopoverTrigger
				render={
					<Button
						variant="outline"
						size="sm"
						aria-label={`Font: ${current?.name ?? "unknown"}`}
						className="w-40 shrink-0 justify-between font-sans font-normal tracking-normal normal-case"
					/>
				}
			>
				<span className="truncate">{current?.name ?? "Font"}</span>
				<ChevronDownIcon className="text-muted-foreground" />
			</PopoverTrigger>
			<PopoverContent align="start" className="w-72 gap-0 p-0">
				<FontList
					fonts={fonts}
					value={value}
					onPick={(font) => {
						onPick(font);
						setIsOpen(false);
					}}
				/>
			</PopoverContent>
		</Popover>
	);
}

function FontList({ fonts, value, onPick }: FontPickerProps) {
	const listId = useId();
	const listRef = useRef<HTMLDivElement>(null);
	const [query, setQuery] = useState("");
	const [activeIndex, setActiveIndex] = useState(0);
	const [scrollTop, setScrollTop] = useState(0);
	const { isPending, isError, refetch } = useQuery(googleFontsQueryOptions);

	const needle = query.trim().toLowerCase();
	const matches = fonts.filter((font) => font.name.toLowerCase().includes(needle));
	const first = Math.floor(scrollTop / ROW_HEIGHT);
	const visible = matches.slice(first, first + LIST_HEIGHT / ROW_HEIGHT + 1);

	function activate(index: number) {
		const next = Math.max(0, Math.min(index, matches.length - 1));
		setActiveIndex(next);
		const list = listRef.current;
		if (!list) return;
		const top = next * ROW_HEIGHT;
		if (top < list.scrollTop) list.scrollTop = top;
		else if (top + ROW_HEIGHT > list.scrollTop + LIST_HEIGHT) list.scrollTop = top + ROW_HEIGHT - LIST_HEIGHT;
	}

	function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
		const active = matches[activeIndex];
		if (e.key === "ArrowDown") activate(activeIndex + 1);
		else if (e.key === "ArrowUp") activate(activeIndex - 1);
		else if (e.key === "Enter" && active) onPick(active);
		else return;
		e.preventDefault();
	}

	return (
		<>
			<div className="relative border-b p-2">
				<Input
					role="combobox"
					aria-label="Search fonts"
					aria-expanded
					aria-controls={listId}
					aria-activedescendant={matches[activeIndex] ? `${listId}-${activeIndex}` : undefined}
					value={query}
					onChange={(e) => {
						setQuery(e.target.value);
						setActiveIndex(0);
						setScrollTop(0);
						if (listRef.current) listRef.current.scrollTop = 0;
					}}
					onKeyDown={handleKeyDown}
					placeholder="Search fonts…"
					className="pr-8"
				/>
				<SearchIcon
					aria-hidden
					className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground"
				/>
			</div>
			<div
				ref={listRef}
				id={listId}
				role="listbox"
				aria-label="Fonts"
				onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
				className="overflow-y-auto"
				// dynamic: whole rows
				style={{ maxHeight: LIST_HEIGHT }}
			>
				{/* dynamic: as tall as all rows, so the scrollbar is right */}
				<div className="relative" style={{ height: matches.length * ROW_HEIGHT }}>
					{visible.map((font, offset) => {
						const index = first + offset;
						return (
							<FontRow
								key={font.value}
								id={`${listId}-${index}`}
								font={font}
								top={index * ROW_HEIGHT}
								position={index + 1}
								total={matches.length}
								isActive={index === activeIndex}
								isPicked={font.value === value}
								onHover={() => setActiveIndex(index)}
								onPick={() => onPick(font)}
							/>
						);
					})}
				</div>
				{matches.length === 0 && !isPending && !isError && (
					<p className="px-2 py-6 text-center text-sm text-muted-foreground">No fonts found.</p>
				)}
			</div>
			{isPending && <p className="border-t px-3 py-2 text-sm text-muted-foreground">Loading more fonts…</p>}
			{isError && (
				<div className="flex items-center justify-between border-t px-3 py-2 text-sm text-muted-foreground">
					Couldn't load more fonts.
					<Button variant="ghost" size="sm" onClick={() => void refetch()}>
						Retry
					</Button>
				</div>
			)}
		</>
	);
}

type FontRowProps = {
	id: string;
	font: FontOption;
	top: number;
	position: number;
	total: number;
	isActive: boolean;
	isPicked: boolean;
	onHover: () => void;
	onPick: () => void;
};

/** how long a row stays in view before its font is loaded, so scrolling past doesn't load them all */
const PREVIEW_DELAY_MS = 150;

function FontRow({ id, font, top, position, total, isActive, isPicked, onHover, onPick }: FontRowProps) {
	useEffect(() => {
		const timer = setTimeout(() => loadFont(font.value), PREVIEW_DELAY_MS);
		return () => clearTimeout(timer);
	}, [font.value]);

	return (
		<div
			id={id}
			role="option"
			aria-selected={isPicked}
			aria-posinset={position}
			aria-setsize={total}
			tabIndex={-1}
			onPointerMove={onHover}
			onClick={onPick}
			onKeyDown={(e) => e.key === "Enter" && onPick()}
			className={cn(
				"absolute inset-x-1 flex cursor-pointer items-center justify-between gap-2 overflow-hidden rounded-sm px-2 text-base",
				fontClassName(font.value),
				isActive && "bg-accent text-accent-foreground",
			)}
			// dynamic: the row's place in the list and its own font
			style={{ top, height: ROW_HEIGHT, fontFamily: fontFamilyCss(font.value), fontWeight: font.weights.includes(400) ? 400 : font.weights[0] }}
		>
			<span className="truncate leading-9">{font.name}</span>
			{isPicked && <CheckIcon aria-hidden className="size-4 shrink-0 text-primary" />}
		</div>
	);
}
