/**
 * Minimal XLSX reader: the first worksheet's cell values as text. An .xlsx file is a zip of XML
 * parts; this reads the zip directory, inflates the parts it needs with the browser's
 * `DecompressionStream`, and resolves shared strings and date-formatted numbers.
 */

type ZipEntry = { method: number; compressedSize: number; localHeaderOffset: number };

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

function readZipDirectory(view: DataView): Map<string, ZipEntry> {
	// the end-of-central-directory record is in the last 22 + 65535 (max comment) bytes
	let eocd = -1;
	for (let i = view.byteLength - 22; i >= Math.max(0, view.byteLength - 22 - 65535); i--) {
		if (view.getUint32(i, true) === EOCD_SIGNATURE) {
			eocd = i;
			break;
		}
	}
	if (eocd < 0) throw new Error("not a zip file");

	const count = view.getUint16(eocd + 10, true);
	let offset = view.getUint32(eocd + 16, true);
	const decoder = new TextDecoder();
	const entries = new Map<string, ZipEntry>();
	for (let n = 0; n < count; n++) {
		if (view.getUint32(offset, true) !== CENTRAL_SIGNATURE) throw new Error("corrupt zip directory");
		const nameLength = view.getUint16(offset + 28, true);
		const extraLength = view.getUint16(offset + 30, true);
		const commentLength = view.getUint16(offset + 32, true);
		const name = decoder.decode(new Uint8Array(view.buffer, view.byteOffset + offset + 46, nameLength));
		entries.set(name, {
			method: view.getUint16(offset + 10, true),
			compressedSize: view.getUint32(offset + 20, true),
			localHeaderOffset: view.getUint32(offset + 42, true),
		});
		offset += 46 + nameLength + extraLength + commentLength;
	}
	return entries;
}

async function readZipEntry(view: DataView, entry: ZipEntry): Promise<string> {
	const at = entry.localHeaderOffset;
	if (view.getUint32(at, true) !== LOCAL_SIGNATURE) throw new Error("corrupt zip entry");
	const start = at + 30 + view.getUint16(at + 26, true) + view.getUint16(at + 28, true);
	const data = new Uint8Array(view.buffer, view.byteOffset + start, entry.compressedSize);
	if (entry.method === 0) return new TextDecoder().decode(data);
	if (entry.method !== 8) throw new Error("unsupported zip compression");
	const stream = new Blob([data.slice()]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
	return new Response(stream).text();
}

function xml(text: string): Document {
	return new DOMParser().parseFromString(text, "application/xml");
}

function byTag(parent: Document | Element, name: string): Element[] {
	return Array.from(parent.getElementsByTagNameNS("*", name));
}

/** `id` attribute in the relationships namespace (`r:id`), whatever prefix the file uses. */
function relationshipId(element: Element): string | null {
	for (const attribute of Array.from(element.attributes)) {
		if (attribute.localName === "id" && attribute.namespaceURI?.includes("relationships")) return attribute.value;
	}
	return null;
}

/** Built-in number formats that display a date (ECMA-376 §18.8.30). */
const BUILTIN_DATE_FORMATS = new Set([14, 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 45, 46, 47, 50, 51, 52, 53, 54, 55, 56, 57, 58]);

function isDateFormatCode(code: string): boolean {
	// ignore quoted literals and [colour]/[locale] sections before looking for day/year tokens
	return /[dy]/i.test(code.replace(/"[^"]*"|\[[^\]]*\]/g, ""));
}

/** For each cell style index, whether it formats numbers as dates. */
function dateStyles(styles: Document | null): boolean[] {
	if (!styles) return [];
	const custom = new Map<number, string>();
	for (const format of byTag(styles, "numFmt")) {
		custom.set(Number(format.getAttribute("numFmtId")), format.getAttribute("formatCode") ?? "");
	}
	const cellXfs = byTag(styles, "cellXfs")[0];
	if (!cellXfs) return [];
	return byTag(cellXfs, "xf").map((xf) => {
		const id = Number(xf.getAttribute("numFmtId") ?? 0);
		const code = custom.get(id);
		return code !== undefined ? isDateFormatCode(code) : BUILTIN_DATE_FORMATS.has(id);
	});
}

/** Excel serial day number → `YYYY-MM-DD`. */
function serialToIsoDate(serial: number, is1904: boolean): string {
	const unixDays = serial - (is1904 ? 24107 : 25569);
	return new Date(Math.round(unixDays * 86_400_000)).toISOString().slice(0, 10);
}

/** "BC12" → 54 (zero-based column index). */
function columnIndex(reference: string): number {
	let index = 0;
	for (const char of reference.replace(/\d+$/, "").toUpperCase()) index = index * 26 + (char.charCodeAt(0) - 64);
	return index - 1;
}

function textOf(element: Element): string {
	// rich text runs: every <t> except phonetic guides (<rPh>)
	return byTag(element, "t")
		.filter((t) => (t.parentElement as Element | null)?.localName !== "rPh")
		.map((t) => t.textContent ?? "")
		.join("");
}

export async function parseXlsx(buffer: ArrayBuffer): Promise<string[][]> {
	const view = new DataView(buffer);
	const entries = readZipDirectory(view);
	const part = async (path: string) => {
		const entry = entries.get(path);
		return entry ? xml(await readZipEntry(view, entry)) : null;
	};

	const workbook = await part("xl/workbook.xml");
	if (!workbook) throw new Error("no workbook");
	const is1904 = ["1", "true"].includes(byTag(workbook, "workbookPr")[0]?.getAttribute("date1904") ?? "");

	// the first sheet in the workbook's order, through its relationship
	let sheetPath = "xl/worksheets/sheet1.xml";
	const firstSheet = byTag(workbook, "sheet")[0];
	const rels = await part("xl/_rels/workbook.xml.rels");
	const rid = firstSheet && relationshipId(firstSheet);
	const target = rid && rels ? byTag(rels, "Relationship").find((r) => r.getAttribute("Id") === rid)?.getAttribute("Target") : null;
	if (target) sheetPath = target.startsWith("/") ? target.slice(1) : `xl/${target}`;

	const [sheet, sharedStringsXml, stylesXml] = await Promise.all([
		part(sheetPath),
		part("xl/sharedStrings.xml"),
		part("xl/styles.xml"),
	]);
	if (!sheet) throw new Error("no worksheet");
	const sharedStrings = sharedStringsXml ? byTag(sharedStringsXml, "si").map(textOf) : [];
	const isDateStyle = dateStyles(stylesXml);

	const rows: string[][] = [];
	let nextRow = 0;
	for (const rowElement of byTag(sheet, "row")) {
		const rowIndex = rowElement.hasAttribute("r") ? Number(rowElement.getAttribute("r")) - 1 : nextRow;
		nextRow = rowIndex + 1;
		const cells: string[] = [];
		let nextColumn = 0;
		for (const cell of byTag(rowElement, "c")) {
			const reference = cell.getAttribute("r");
			const column = reference ? columnIndex(reference) : nextColumn;
			nextColumn = column + 1;
			const type = cell.getAttribute("t");
			const raw = byTag(cell, "v")[0]?.textContent ?? "";
			let value: string;
			if (type === "s") value = sharedStrings[Number(raw)] ?? "";
			else if (type === "inlineStr") value = textOf(byTag(cell, "is")[0] ?? cell);
			else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
			else if (type === "str" || type === "e" || type === "d") value = raw;
			else if (raw !== "" && isDateStyle[Number(cell.getAttribute("s") ?? 0)]) value = serialToIsoDate(Number(raw), is1904);
			else value = raw;
			while (cells.length < column) cells.push("");
			cells[column] = value;
		}
		while (rows.length < rowIndex) rows.push([]);
		rows[rowIndex] = cells;
	}
	return rows;
}
