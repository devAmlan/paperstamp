import { expect, test } from "bun:test";
import { DATE_FORMATS, formatDate } from "@paperstamp/shared/date-format";
import { certificatePlaceholders } from "./placeholders";

test("formats ISO dates and leaves anything else alone", () => {
	expect(DATE_FORMATS.map((format) => formatDate("2026-03-05", format))).toEqual([
		"2026-03-05",
		"05-Mar-2026",
		"05/03/2026",
		"03/05/2026",
		"5 March 2026",
		"March 5, 2026",
	]);
	expect(formatDate("", "D MMMM YYYY")).toBe("");
	expect(formatDate("soon", "D MMMM YYYY")).toBe("soon");
});

test("certificates print built-in and custom dates in the design's format", () => {
	process.env.PUBLIC_APP_URL ??= "http://localhost:5173";
	const context = {
		code: "CODE",
		issueDate: "2026-03-05",
		expirationDate: null,
		issuer: { name: "Acme", supportEmail: null },
		template: { name: "Course", description: null },
		values: { "[custom.start]": "2026-01-02", "[custom.note]": "2026-01-02" },
	};
	const values = certificatePlaceholders({
		...context,
		document: {
			dateFormat: "D MMMM YYYY",
			customAttributes: [
				{ placeholder: "[custom.start]", type: "date" },
				{ placeholder: "[custom.note]", type: "text" },
			],
		},
	});
	expect(values["[certificate.issued_on]"]).toBe("5 March 2026");
	expect(values["[certificate.expires_on]"]).toBe("");
	expect(values["[custom.start]"]).toBe("2 January 2026");
	expect(values["[custom.note]"]).toBe("2026-01-02");
	// designs saved before this setting
	expect(certificatePlaceholders({ ...context, document: {} })["[certificate.issued_on]"]).toBe(
		"2026-03-05",
	);
});
