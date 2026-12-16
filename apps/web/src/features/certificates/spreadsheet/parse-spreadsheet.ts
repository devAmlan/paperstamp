import { decodeText, parseCsv } from "./parse-csv";
import { parseXlsx } from "./parse-xlsx";

export const MAX_SPREADSHEET_ROWS = 5000;
export const MAX_SPREADSHEET_COLUMNS = 50;
const MAX_CELL_LENGTH = 1000;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export const SPREADSHEET_ACCEPT = ".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export type ParsedSpreadsheet = { headers: string[]; rows: string[][] };

/** A problem with the file itself, with a message to show as is. */
export class SpreadsheetError extends Error {}

const isBlank = (cells: readonly string[]) => cells.every((c) => c.trim() === "");

/**
 * Reads a CSV or XLSX file: the first non-blank row is the header row, blank rows are dropped,
 * and trailing columns with no header are cut off.
 */
export async function parseSpreadsheet(file: File): Promise<ParsedSpreadsheet> {
	const name = file.name.toLowerCase();
	if (name.endsWith(".xls")) {
		throw new SpreadsheetError("Old .xls files aren't supported. Save it as .xlsx or .csv and upload that.");
	}
	if (!name.endsWith(".csv") && !name.endsWith(".xlsx")) {
		throw new SpreadsheetError("Upload a .csv or .xlsx file.");
	}
	if (file.size > MAX_FILE_BYTES) throw new SpreadsheetError("The file is larger than 10 MB.");

	let cells: string[][];
	try {
		const buffer = await file.arrayBuffer();
		cells = name.endsWith(".csv") ? parseCsv(decodeText(buffer)) : await parseXlsx(buffer);
	} catch {
		throw new SpreadsheetError("Couldn't read this file. Check that it's a valid spreadsheet.");
	}

	const nonBlank = cells.filter((row) => !isBlank(row));
	const [headerRow, ...dataRows] = nonBlank;
	if (!headerRow) throw new SpreadsheetError("The file is empty.");

	let width = headerRow.length;
	while (width > 0 && (headerRow[width - 1] ?? "").trim() === "") width--;
	const headers = headerRow.slice(0, width).map((h) => h.trim());
	if (headers.length > MAX_SPREADSHEET_COLUMNS) {
		throw new SpreadsheetError(`Use at most ${MAX_SPREADSHEET_COLUMNS} columns.`);
	}
	if (dataRows.length === 0) throw new SpreadsheetError("The file has a header row but no recipients.");
	if (dataRows.length > MAX_SPREADSHEET_ROWS) {
		throw new SpreadsheetError(`Upload at most ${MAX_SPREADSHEET_ROWS.toLocaleString()} recipients at a time.`);
	}

	const rows = dataRows
		.map((row) => Array.from({ length: width }, (_, i) => (row[i] ?? "").trim()))
		.filter((row) => !isBlank(row));
	const longRow = rows.findIndex((row) => row.some((cell) => cell.length > MAX_CELL_LENGTH));
	if (longRow >= 0) {
		throw new SpreadsheetError(`Row ${longRow + 2} has a cell longer than ${MAX_CELL_LENGTH} characters.`);
	}
	return { headers, rows };
}
