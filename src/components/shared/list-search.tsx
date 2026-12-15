import { SearchIcon } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** wait this long after the last keystroke before searching */
const DEBOUNCE_MS = 300;

type ListSearchProps = {
	/** plural noun for the placeholder, e.g. "designs" */
	plural: string;
	/** says what the search matches, e.g. "Search by name, email or certificate ID" */
	placeholder?: string;
	/** the applied search (e.g. from the URL) */
	value: string;
	/** called with the trimmed text; an empty string clears the search */
	onSearch: (value: string) => void;
};

/**
 * Search box that searches as you type (debounced), or immediately on Enter / the search button.
 * It keeps focus while results update, and follows `value` when it changes elsewhere (e.g. browser
 * back) without overwriting what the user is typing.
 */
export function ListSearch({ plural, placeholder = `Search ${plural}`, value, onSearch }: ListSearchProps) {
	const [draft, setDraft] = useState(value);
	const [seenValue, setSeenValue] = useState(value);
	const [submitted, setSubmitted] = useState(value);
	const timer = useRef<number | undefined>(undefined);

	// a new applied value we didn't submit ourselves: show it (adjusting state during render)
	if (value !== seenValue) {
		setSeenValue(value);
		if (value !== submitted) {
			setDraft(value);
			setSubmitted(value);
		}
	}

	// sync with an external system (a timer): cancel a pending search on unmount
	useEffect(() => () => window.clearTimeout(timer.current), []);

	function apply(text: string) {
		window.clearTimeout(timer.current);
		const next = text.trim();
		setSubmitted(next);
		if (next !== value) onSearch(next);
	}

	function handleChange(text: string) {
		setDraft(text);
		window.clearTimeout(timer.current);
		timer.current = window.setTimeout(() => apply(text), DEBOUNCE_MS);
	}

	function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		apply(draft);
	}

	return (
		<form role="search" className="flex" onSubmit={handleSubmit}>
			<Input
				type="search"
				placeholder={placeholder}
				aria-label={placeholder}
				value={draft}
				onChange={(event) => handleChange(event.target.value)}
				className="w-64 rounded-r-none md:w-80"
			/>
			<Button
				type="submit"
				variant="outline"
				size="icon"
				aria-label="Search"
				className="rounded-l-none border-l-0"
			>
				<SearchIcon />
			</Button>
		</form>
	);
}
