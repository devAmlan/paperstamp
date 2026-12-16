import { z } from "@hono/zod-openapi";
import { SHARE_CHANNELS } from "@/drizzle/schema";
import {
	DURATION_UNITS,
	TEMPLATE_FORMATS,
	TEMPLATE_LEVELS,
	TEMPLATE_TYPES,
} from "@/routes/v1/certificate-templates/schema";

export const BuiltinAssetParamSchema = z.object({
	file: z
		.string()
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\.svg$/)
		.openapi({
			description: "Built-in asset file name: `<name>.svg` for an `assetId` of `builtin:<name>`",
			example: "seal-gold.svg",
			param: { name: "file", in: "path" },
		}),
});

export const BuiltinAssetQuerySchema = z.object({
	colors: z
		.string()
		.regex(/^[0-9a-f]{6}-[0-9a-f]{6}(?:,[0-9a-f]{6}-[0-9a-f]{6}){0,19}$/)
		.optional()
		.openapi({
			description: "Colors to replace, as `<original>-<new>` pairs without `#`",
			example: "c9a227-1d6ce0",
			param: { name: "colors", in: "query" },
		}),
});

export const SvgResponseSchema = z
	.string()
	.openapi({ description: "SVG markup", format: "binary", example: "<svg …/>" });

export const CertificateCodeParamSchema = z.object({
	code: z
		.string()
		.regex(/^[A-Za-z0-9]{16}$/)
		.transform((code) => code.toUpperCase())
		.openapi({
			description: "Public certificate code (16 letters and digits)",
			example: "7K2QX9M4A1BZ0P3R",
			param: { name: "code", in: "path" },
		}),
});

export const PublicCertificateSchema = z
	.object({
		code: z.string().openapi({ description: "Certificate code", example: "7K2QX9M4A1BZ0P3R" }),
		recipientName: z.string().openapi({ description: "Name as printed", example: "Ishaan Gupta" }),
		issuerName: z.string().openapi({ description: "Issuing organisation", example: "test org" }),
		issuerLogoUrl: z.url().nullable().openapi({
			description: "The issuer's logo, if they have one",
			example: "https://api.example.com/v1/public/certificates/7K2QX9M4A1BZ0P3R/logo",
		}),
		issuerEmail: z.email().nullable().openapi({
			description: "The issuer's support email, if set",
			example: "support@example.com",
		}),
		brandColor: z
			.string()
			.nullable()
			.openapi({ description: "The issuer's color, #RRGGBB; null = default", example: "#4F39F6" }),
		certificateTemplateName: z
			.string()
			.openapi({ description: "What the certificate is for", example: "The AI Notes" }),
		certificateTemplateDescription: z
			.string()
			.nullable()
			.openapi({ description: "Template description, if any", example: null }),
		type: z
			.enum(TEMPLATE_TYPES)
			.nullable()
			.openapi({ description: "What it was awarded for", example: "course" }),
		level: z
			.enum(TEMPLATE_LEVELS)
			.nullable()
			.openapi({ description: "Level", example: "advanced" }),
		format: z
			.enum(TEMPLATE_FORMATS)
			.nullable()
			.openapi({ description: "How it was held", example: "online" }),
		duration: z
			.object({
				value: z.number().openapi({ description: "Length", example: 12 }),
				unit: z.enum(DURATION_UNITS).openapi({ description: "Its unit", example: "hours" }),
			})
			.nullable()
			.openapi({ description: "How long it took, if set" }),
		skills: z
			.array(z.string())
			.openapi({ description: "Skills it stands for", example: ["Machine learning"] }),
		issueDate: z.iso.date().openapi({ description: "Issue date", example: "2026-11-28" }),
		expirationDate: z.iso
			.date()
			.nullable()
			.openapi({ description: "Expiry date, if any", example: "2027-11-28" }),
		status: z
			.enum(["valid", "expired"])
			.openapi({ description: "Whether the certificate is currently valid", example: "valid" }),
		imageUrl: z.url().openapi({
			description: "PNG of the certificate",
			example: "https://api.example.com/v1/public/certificates/7K2QX9M4A1BZ0P3R/image",
		}),
	})
	.openapi("PublicCertificate");

export const PublicDownloadQuerySchema = z.object({
	format: z
		.enum(["pdf", "png"])
		.default("pdf")
		.openapi({ description: "PDF or PNG (300 dpi)", example: "pdf" }),
});

export const BinaryResponseSchema = z
	.string()
	.openapi({ description: "Binary file", format: "binary" });

export const FontFileParamSchema = z.object({
	id: z
		.string()
		.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
		.openapi({
			description: "Font id, as in `google:<id>`",
			example: "playfair-display",
			param: { name: "id", in: "path" },
		}),
	file: z
		.string()
		.regex(/^(?:font\.css|[a-z0-9-]+\.woff2)$/)
		.openapi({
			description: "`font.css`, or a file it refers to",
			example: "font.css",
			param: { name: "file", in: "path" },
		}),
});

export const FontListSchema = z
	.object({
		data: z.array(
			z.object({
				id: z.string().openapi({ description: "Font id", example: "playfair-display" }),
				name: z.string().openapi({ description: "Font name", example: "Playfair Display" }),
				weights: z
					.array(z.number().int())
					.openapi({ description: "CSS font weights it comes in", example: [400, 700] }),
			}),
		),
	})
	.openapi("FontList");

export const CertificateEventSchema = z
	.discriminatedUnion("type", [
		z.object({
			type: z.literal("viewed").openapi({ description: "Opened the page", example: "viewed" }),
		}),
		z.object({
			type: z.literal("shared").openapi({ description: "Used a share button", example: "shared" }),
			channel: z
				.enum(SHARE_CHANNELS)
				.openapi({ description: "Where it was shared", example: "linkedin" }),
		}),
	])
	.openapi("CertificateEvent");
