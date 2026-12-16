/** Date formats a design can print its dates in; the first is the default. */
export const DATE_FORMATS = [
	"YYYY-MM-DD",
	"DD-MMM-YYYY",
	"DD/MM/YYYY",
	"MM/DD/YYYY",
	"D MMMM YYYY",
	"MMMM D, YYYY",
] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];
export const DEFAULT_DATE_FORMAT: DateFormat = "YYYY-MM-DD";

const MONTHS = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

/** `YYYY-MM-DD` in the given format; anything else is returned unchanged. Used by the editor and by the API renderer. */
export function formatDate(value: string, format: DateFormat): string {
	const [, year, month, day] = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) ?? [];
	const monthName = MONTHS[Number(month) - 1];
	if (!year || !month || !day || !monthName) return value;
	const parts: Record<string, string> = {
		YYYY: year,
		MMMM: monthName,
		MMM: monthName.slice(0, 3),
		MM: month,
		DD: day,
		D: String(Number(day)),
	};
	return format.replace(/YYYY|MMMM|MMM|MM|DD|D/g, (token) => parts[token] ?? token);
}
