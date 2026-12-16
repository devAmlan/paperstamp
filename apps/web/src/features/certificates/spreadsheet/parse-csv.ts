const DELIMITERS = [",", ";", "\t"] as const;

/** The delimiter that splits the first line into the most cells (Excel uses `;` in some locales). */
function detectDelimiter(text: string): string {
	const firstLine = text.slice(0, text.search(/\r?\n|$/));
	let best: string = ",";
	let bestCount = 0;
	for (const delimiter of DELIMITERS) {
		const count = firstLine.split(delimiter).length;
		if (count > bestCount) {
			best = delimiter;
			bestCount = count;
		}
	}
	return best;
}

/** Parses CSV text (RFC 4180: quoted cells, doubled quotes, newlines inside quotes) into rows of cells. */
export function parseCsv(input: string): string[][] {
	const text = input.replace(/^\uFEFF/, "");
	const delimiter = detectDelimiter(text);
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = "";
	let inQuotes = false;

	for (let i = 0; i < text.length; i++) {
		const char = text[i];
		if (inQuotes) {
			if (char === '"') {
				if (text[i + 1] === '"') {
					cell += '"';
					i++;
				} else {
					inQuotes = false;
				}
			} else {
				cell += char;
			}
		} else if (char === '"' && cell === "") {
			inQuotes = true;
		} else if (char === delimiter) {
			row.push(cell);
			cell = "";
		} else if (char === "\n" || char === "\r") {
			if (char === "\r" && text[i + 1] === "\n") i++;
			row.push(cell);
			rows.push(row);
			row = [];
			cell = "";
		} else {
			cell += char;
		}
	}
	if (cell !== "" || row.length > 0) {
		row.push(cell);
		rows.push(row);
	}
	return rows;
}

/** UTF-8, falling back to Windows-1252 for files saved by older Excel versions. */
export function decodeText(bytes: ArrayBuffer): string {
	try {
		return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
	} catch {
		return new TextDecoder("windows-1252").decode(bytes);
	}
}
